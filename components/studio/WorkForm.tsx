'use client';
import { useEffect, useRef, useState } from 'react';
import { aliases } from './LogicVersions';
import { useRouter } from 'next/navigation';
import { Cover } from '@/components/Cover';
import { HookEditor } from './HookEditor';
import { generateCover, newSeed } from '@/lib/cover';
import { analyse, normalise, saveWork, uploadFile } from '@/lib/studio/pipeline';
import type { Kind, Visibility, Work } from '@/lib/types';

export type Draft = Omit<Work, 'id' | 'slug' | 'order' | 'createdAt'> & { id?: string };

const VIS: [Visibility, string][] = [
  ['shelf', 'on the shelf'],
  ['link', 'by link only — not listed'],
  ['hidden', 'hidden — nobody can open it'],
];

type Mix = {id:string; name:string; time:number; project?:string; applied?:number; workId?:string; saved?:Pick<Work,'audioUrl'|'durationSec'|'peaks'|'mood'|'key'|'bpm'|'hook'>};
export function WorkForm({ initial, isNew = false, tracks }: { initial: Draft; isNew?: boolean; tracks?:Pick<Work,'id'|'title'>[] }) {
  const [mixes,setMixes]=useState<Mix[]>([]);
  const [preview,setPreview]=useState('');
  const [pending,setPending]=useState('');
  const mix=mixes.find(item=>item.id===preview);
  const src=mix?.saved?.audioUrl ?? (mix?'/api/studio/versions?file='+mix.id:'');
  useEffect(()=>{
    if(!initial.id || !tracks) return;
    const norm=(value:string)=>value.toLowerCase().replace(/[-_ ]/g,'');
    async function refresh(){
      const response=await fetch('/api/studio/versions?work='+encodeURIComponent(initial.id!));
      if(!response.ok) return;
      const rows:Mix[]=await response.json();
      setMixes(rows.filter(row=>{
        if(!row.project) return row.saved?.audioUrl!==initial.audioUrl;
        const link=rows.filter(item=>item.project===row.project && item.applied).sort((left,right)=>right.applied!-left.applied!)[0];
        const matches=tracks?.filter(item=>[norm(row.project!),norm(row.project!.replace(/^newyork\d+-/i,''))].includes(norm(item.title)));
        return (link?.workId??aliases[row.project]??(matches?.length===1?matches[0].id:null))===initial.id;
      }));
    }
    refresh();
    const timer=setInterval(refresh,10000);
    return ()=>clearInterval(timer);
  },[initial.id,initial.audioUrl,tracks]);
  const router = useRouter();
  const [w, setW] = useState<Draft>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [rep, setRep] = useState('');
  const fileIn = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setW((o) => ({ ...o, [k]: v }));

  const defaultHook = (dur: number) => {
    const start = Math.min(Math.round(dur * 0.3), Math.max(0, Math.floor(dur - 16)));
    return { start, end: Math.min(Math.round(dur), start + 16) };
  };
  const setKind = (kind: Kind) => setW((o) => ({ ...o, kind, hook: kind === 'song' ? (o.hook ?? defaultHook(o.durationSec)) : kind === 'demo' ? o.hook : undefined }));

  // Swap in a new mix: re-analyse and re-encode, keep title, note, cover, kind and visibility.
  const replaceAudio = async (f: File | undefined, version='') => {
    if (!f) return;
    setBusy(true);
    setErr('');
    try {
      setRep('Reading and analysing…');
      const a = await analyse(f, () => {});
      const mp3 = await normalise(f, (p) => setRep(`Normalising and encoding… ${Math.round(p * 100)}%`));
      setRep('Uploading…');
      const base = f.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').toLowerCase() || 'track';
      const audioUrl = await uploadFile(mp3, `audio/${base}.mp3`);
      setW((o) => ({
        ...o,
        audioUrl, peaks: a.peaks, durationSec: a.durationSec, bpm: a.bpm, key: a.key, mood: a.mood,
        // old hook times belong to the old audio
        hook: o.hook || o.kind === 'song' ? (a.hook ?? defaultHook(a.durationSec)) : undefined,
      }));
      setPending(version);
      setPreview('');
      setRep('Ready to save in Studio.');
    } catch (ex) {
      setErr((ex as Error).message || 'Could not replace the audio.');
      setRep('');
    }
    setBusy(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await saveWork(w);
      if(pending) {
        const response=await fetch('/api/studio/versions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:pending,workId:w.id})});
        if(!response.ok) throw Error('Saved audio, but could not link the Logic project.');
      }
      router.push('/studio');
      router.refresh();
    } catch (ex) {
      setErr((ex as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!w.id || !confirm(`Delete “${w.title}” and its audio? This cannot be undone.`)) return;
    setBusy(true);
    const r = await fetch('/api/studio/works', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'delete', id: w.id }) });
    if (r.ok) { router.push('/studio'); router.refresh(); } else { setErr('Could not delete.'); setBusy(false); }
  };

  const ownImage = async (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return setErr('Use a PNG, JPEG or WebP image.');
    setBusy(true);
    try {
      set('coverImageUrl', await uploadFile(f, `covers/${f.name}`));
      setErr('');
    } catch (ex) {
      setErr((ex as Error).message);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={save}>
      <div className="f wide">
        {!isNew && <label className="lab">Audio versions
          <select aria-label="Audio versions" disabled={busy} value={preview} style={{display:'block',width:'100%',marginTop:8,padding:12,color:'var(--ink)',background:'transparent',border:'1px solid var(--line2)'}} onChange={event=>setPreview(event.target.value)}>
            <option value="">{w.audioUrl===initial.audioUrl?'Current Studio audio':'Unsaved mix'}</option>
            {mixes.map(item=><option key={item.id} value={item.id}>{item.name} · {new Date(item.time).toLocaleString()}</option>)}
          </select>
        </label>}
        <audio key={src||w.audioUrl} controls preload="metadata" src={src||w.audioUrl} style={{ width: '100%' }} />
        {mix && <button type="button" className="btn" disabled={busy} onClick={async()=>{
          if(mix.saved){
            setW(old=>({...old,...mix.saved,hook:mix.saved?.hook}));
            setPending('');setPreview('');setRep('Ready to save in Studio.');
            return;
          }
          setBusy(true);
          try {
            const response=await fetch(src);
            if(!response.ok) throw Error('Audio unavailable');
            await replaceAudio(new File([await response.blob()],mix.name),mix.project?mix.id:'');
          } catch(error){setErr((error as Error).message);setBusy(false)}
        }}>Use this version</button>}
        {!isNew && (
          <div className="acts" style={{ marginTop: 10, alignItems: 'center', gap: 14 }}>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => fileIn.current?.click()}>replace audio</button>
            <input ref={fileIn} type="file" accept=".wav,.mp3,.aif,.aiff,audio/*" hidden onChange={(e) => { replaceAudio(e.target.files?.[0]); e.target.value = ''; }} />
            <small style={{ color: 'var(--muted)' }}>{rep || 'Keeps title, note, cover and visibility. Tempo, key, waveform and hook are re-detected.'}</small>
          </div>
        )}
      </div>

      <div className="f"><label htmlFor="t">title</label><input id="t" type="text" required maxLength={120} value={w.title} onChange={(e) => set('title', e.target.value)} /></div>
      <div className="f">
        <span className="lab">kind</span>
        <div className="seg" role="group" aria-label="Kind">
          {(['song', 'demo', 'motif'] as Kind[]).map((k) => <button type="button" key={k} aria-pressed={w.kind === k} onClick={() => setKind(k)}>{k}</button>)}
        </div>
      </div>
      <div className="f"><label htmlFor="g">genre</label><input id="g" type="text" value={w.genre} onChange={(e) => set('genre', e.target.value.toLowerCase())} /></div>
      <div className="f"><label htmlFor="b">bpm</label><input id="b" type="number" min={20} max={300} required value={w.bpm} onChange={(e) => set('bpm', +e.target.value)} /></div>
      <div className="f"><label htmlFor="k">key</label><input id="k" type="text" maxLength={12} value={w.key} onChange={(e) => set('key', e.target.value)} /></div>
      <div className="f"><label htmlFor="y">year (optional)</label><input id="y" type="number" min={1900} max={2100} value={w.year ?? ''} onChange={(e) => set('year', e.target.value ? +e.target.value : undefined)} /></div>
      <div className="f wide"><label htmlFor="n">note (one or two lines, optional)</label><textarea id="n" maxLength={300} value={w.note ?? ''} onChange={(e) => set('note', e.target.value)} /></div>

      {w.kind === 'demo' && (
        <div className="f wide">
          <span className="lab">hook (optional for demos)</span>
          <div className="acts">
            {w.hook
              ? <button type="button" className="btn ghost" onClick={() => set('hook', undefined)}>remove hook</button>
              : <button type="button" className="btn ghost" onClick={() => set('hook', defaultHook(w.durationSec))}>add hook</button>}
          </div>
        </div>
      )}

      {(w.kind === 'song' || w.kind === 'demo') && w.hook && (
        <HookEditor peaks={w.peaks} duration={w.durationSec} audioUrl={w.audioUrl} hook={w.hook} onChange={(h) => set('hook', h)} />
      )}

      <div className="f wide">
        <span className="lab">cover</span>
        <div className="cvbox">
          <div className="big"><Cover cover={w.cover} imageUrl={w.coverImageUrl} /></div>
          <div className="acts">
            <button type="button" className="btn ghost" onClick={() => set('cover', generateCover(w.mood, newSeed()))}>regenerate</button>
            <label className="btn ghost" style={{ color: 'var(--ink)', fontSize: 14, cursor: 'pointer' }}>
              use my own image
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => ownImage(e.target.files?.[0])} />
            </label>
            {w.coverImageUrl && <button type="button" className="btn ghost" onClick={() => set('coverImageUrl', undefined)}>back to generated</button>}
          </div>
        </div>
      </div>

      <fieldset className="f wide" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="lab" style={{ padding: 0, marginBottom: 8 }}>visibility</legend>
        <div className="vis">
          {VIS.map(([v, label]) => (
            <label key={v}><input type="radio" name="vis" checked={w.visibility === v} onChange={() => set('visibility', v)} /> {label}</label>
          ))}
        </div>
      </fieldset>

      <div className="actions">
        <button className="btn" disabled={busy}>{busy ? 'saving…' : isNew ? 'add to library' : 'save'}</button>
        <button type="button" className="btn ghost" onClick={() => router.push('/studio')} disabled={busy}>cancel</button>
        {!isNew && <button type="button" className="btn danger" style={{ marginLeft: 'auto' }} onClick={remove} disabled={busy}>delete</button>}
        {err && <span className="err" role="alert">{err}</span>}
      </div>
    </form>
  );
}
