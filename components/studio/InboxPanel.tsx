'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { analyse, normalise, saveWork, uploadFile } from '@/lib/studio/pipeline';
import { generateCover, newSeed } from '@/lib/cover';

interface Item { name: string; size: number }
type Row = Item & { match?: { id: string; title: string }; on: boolean; state: string };

const stemOf = (n: string) => n.replace(/\.[^.]+$/, '');
const norm = (s: string) => s.toLowerCase().replace(/[-_\s]+/g, ' ').trim();
const defaultHook = (dur: number) => {
  const start = Math.min(Math.round(dur * 0.3), Math.max(0, Math.floor(dur - 16)));
  return { start, end: Math.min(Math.round(dur), start + 16) };
};
const mb = (n: number) => (n / 1048576).toFixed(1) + ' MB';

/** Bounces dropped in the inbox folder: new names become hidden works, matching titles get their audio replaced. */
export function InboxPanel() {
  const router = useRouter();
  const [dir, setDir] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const [li, ws] = await Promise.all([fetch('/api/studio/inbox'), fetch('/api/studio/works')]);
    if (!li.ok) return setMsg('Inbox is only available in the local studio.');
    const { dir, files } = await li.json();
    const works: { id: string; title: string }[] = ws.ok ? await ws.json() : [];
    setDir(dir);
    setRows(files.map((f: Item) => ({ ...f, match: works.find((w) => norm(w.title) === norm(stemOf(f.name))), on: true, state: '' })));
  }, []);
  useEffect(() => { load(); }, [load]);

  const patch = (name: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.name === name ? { ...r, ...p } : r)));

  const run = async () => {
    setBusy(true);
    setMsg('');
    const ws: any[] = await (await fetch('/api/studio/works')).json();
    let n = 0;
    for (const r of rows.filter((x) => x.on)) {
      try {
        patch(r.name, { state: 'reading…' });
        const bytes = await (await fetch(`/api/studio/inbox?file=${encodeURIComponent(r.name)}`)).blob();
        const file = new File([bytes], r.name);
        const a = await analyse(file, () => {});
        patch(r.name, { state: 'encoding… 0%' });
        const mp3 = await normalise(file, (p) => patch(r.name, { state: `encoding… ${Math.round(p * 100)}%` }));
        patch(r.name, { state: 'saving…' });
        const base = stemOf(r.name).replace(/[^\w-]+/g, '-').toLowerCase() || 'track';
        const audioUrl = await uploadFile(mp3, `audio/${base}.mp3`);
        const existing = r.match && ws.find((w) => w.id === r.match!.id);
        if (existing) {
          await saveWork({
            ...existing, audioUrl, peaks: a.peaks, durationSec: a.durationSec, bpm: a.bpm, key: a.key, mood: a.mood,
            hook: existing.hook || existing.kind === 'song' ? (a.hook ?? defaultHook(a.durationSec)) : undefined,
          });
        } else {
          const kind = a.durationSec >= 60 ? 'song' : a.durationSec >= 15 ? 'demo' : 'motif';
          await saveWork({
            title: stemOf(r.name).replace(/[-_]+/g, ' ').trim(),
            kind, genre: a.genre, bpm: a.bpm, key: a.key, durationSec: a.durationSec,
            hook: kind === 'song' || kind === 'demo' ? (a.hook ?? undefined) : undefined,
            audioUrl, peaks: a.peaks, mood: a.mood, cover: generateCover(a.mood, newSeed()), visibility: 'hidden',
          });
        }
        await fetch('/api/studio/inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'done', file: r.name }) });
        patch(r.name, { state: 'done ✓' });
        n++;
      } catch (e) {
        patch(r.name, { state: 'failed: ' + ((e as Error).message || 'error') });
      }
    }
    setBusy(false);
    setMsg(n ? `${n} imported. New works are hidden — open them to set a genre, note and “on the shelf”, then commit and push.` : '');
    router.refresh();
    if (n) setTimeout(load, 1200);
  };

  if (!rows.length && !msg) return <p style={{ color: 'var(--muted)', fontSize: 14, margin: '0 0 24px' }}>Inbox is empty{dir ? <> — drop bounces into <code>{dir}</code></> : ''}.</p>;

  const todo = rows.filter((r) => r.on).length;
  return (
    <section style={{ border: '1px solid var(--line2)', padding: 20, margin: '0 0 28px' }} aria-label="Inbox">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>inbox <span style={{ color: 'var(--muted)', fontSize: 14 }}>{dir}</span></h3>
        <button className="btn" disabled={busy || !todo} onClick={run}>{busy ? 'importing…' : `import ${todo} file${todo === 1 ? '' : 's'}`}</button>
      </div>
      <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'grid', gap: 8 }}>
        {rows.map((r) => (
          <li key={r.name} style={{ display: 'flex', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <input type="checkbox" checked={r.on} disabled={busy} aria-label={`Import ${r.name}`} onChange={(e) => patch(r.name, { on: e.target.checked })} />
            <span>{r.name}</span>
            <span style={{ color: 'var(--muted)', fontSize: 14 }}>{mb(r.size)}</span>
            <span style={{ color: 'var(--soft)', fontSize: 14 }}>{r.match ? `→ replaces audio of “${r.match.title}”` : '→ new work, hidden'}</span>
            {r.state && <span style={{ color: 'var(--muted)', fontSize: 14 }}>{r.state}</span>}
          </li>
        ))}
      </ul>
      {msg && <p style={{ margin: '14px 0 0', color: 'var(--soft)', fontSize: 14 }}>{msg}</p>}
    </section>
  );
}
