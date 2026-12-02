'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Cover } from '@/components/Cover';
import { fmt } from '@/lib/format';
import type { CoverParams, Kind, Visibility } from '@/lib/types';

interface Row { id: string; slug: string; title: string; kind: Kind; visibility: Visibility; genre: string; bpm: number; key: string; durationSec: number; cover: CoverParams; coverImageUrl?: string }

export function WorkList({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [drag, setDrag] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const before = useRef(initial);

  const persist = async (next: Row[]) => {
    setErr('');
    const r = await fetch('/api/studio/works', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'reorder', ids: next.map((x) => x.id) }) });
    if (!r.ok) { setErr('Could not save the new order.'); setRows(before.current); } else before.current = next;
  };
  const move = (id: string, to: number) => {
    setRows((cur) => {
      const from = cur.findIndex((x) => x.id === id);
      if (from < 0 || to < 0 || to >= cur.length || from === to) return cur;
      const n = [...cur];
      n.splice(to, 0, n.splice(from, 1)[0]);
      return n;
    });
  };

  if (!rows.length) return <p style={{ color: 'var(--muted)' }}>Nothing here yet. Upload a WAV, MP3 or AIFF to begin.</p>;
  return (
    <div role="list" onDragOver={(e) => e.preventDefault()}>
      {err && <p className="err" role="alert">{err}</p>}
      {rows.map((w, i) => (
        <div
          key={w.id}
          role="listitem"
          className="row"
          data-drag={drag === w.id}
          draggable
          onDragStart={(e) => { setDrag(w.id); e.dataTransfer.effectAllowed = 'move'; }}
          onDragEnter={() => drag && drag !== w.id && move(drag, i)}
          onDragEnd={() => { setDrag(null); persist(rows); }}
        >
          <span className="grip" aria-hidden="true">⋮⋮</span>
          <div className="cv"><Cover cover={w.cover} imageUrl={w.coverImageUrl} /></div>
          <div className="t">
            <Link href={`/studio/${w.id}`}>{w.title.toLowerCase()}</Link>
            <small>{[w.genre, w.bpm + ' bpm', w.key, fmt(w.durationSec)].join(' · ')}</small>
          </div>
          <span className="tag">{w.kind}</span>
          <span className={`tag${w.visibility === 'shelf' ? '' : ' dim'}`}>{w.visibility}</span>
          <div className="mv">
            <button className="btn ghost sm" aria-label={`Move ${w.title} up`} disabled={i === 0} onClick={() => { const n = [...rows]; n.splice(i - 1, 0, n.splice(i, 1)[0]); setRows(n); persist(n); }}>↑</button>
            <button className="btn ghost sm" aria-label={`Move ${w.title} down`} disabled={i === rows.length - 1} onClick={() => { const n = [...rows]; n.splice(i + 1, 0, n.splice(i, 1)[0]); setRows(n); persist(n); }}>↓</button>
          </div>
        </div>
      ))}
    </div>
  );
}
