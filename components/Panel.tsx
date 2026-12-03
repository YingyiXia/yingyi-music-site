'use client';

import { useEffect, useRef, useState } from 'react';
import { usePlayer, usePos, rangeOf } from './PlayerProvider';
import { fmt } from '@/lib/format';
import type { PublicWork } from '@/lib/types';

const NB = 72;

function Wave({ w, mode }: { w: PublicWork; mode: 'hook' | 'full' }) {
  const idx = usePos((p) => Math.floor((p / w.durationSec) * NB));
  const [a, z] = rangeOf(w, mode);
  const ra = Math.floor((a / w.durationSec) * NB);
  const rz = Math.ceil((z / w.durationSec) * NB);
  const per = w.peaks.length / NB;
  return (
    <div className="wave" aria-hidden="true">
      {Array.from({ length: NB }, (_, i) => {
        let m = 0;
        for (let k = Math.floor(i * per); k < Math.floor((i + 1) * per); k++) m = Math.max(m, w.peaks[k] ?? 0);
        const inR = i >= ra && i < rz;
        const cls = inR ? (i < idx ? 'p' : 'r') : i < idx ? 'r' : '';
        return <span key={`${w.id}-${i}`} className={cls} style={{ height: 6 + m * 46, animationDelay: i * 5 + 'ms' }} />;
      })}
    </div>
  );
}

export function Panel() {
  const { sel, shelf, mode, playing, toggle, setMode } = usePlayer();
  const [shown, setShown] = useState(sel);
  const [leaving, setLeaving] = useState(false);
  const animate = useRef(false);

  // old text fades out (fast), then the new text rises in
  useEffect(() => {
    if (!sel || sel.id === shown?.id) return;
    setLeaving(true);
    const t = setTimeout(() => {
      animate.current = true;
      setShown(sel);
      setLeaving(false);
    }, 220);
    return () => clearTimeout(t);
  }, [sel, shown?.id]);

  if (!shown) return <div className="panel"><p className="note">No works yet.</p></div>;
  const w = shown;
  const song = (w.kind === 'song' || w.kind === 'demo') && !!w.hook;
  const idx = shelf.findIndex((x) => x.id === w.id);
  const cls = (d: number, extra = '') => ({ className: (extra + (animate.current ? ' swap' : '')).trim(), style: { ['--sd' as string]: d + 'ms' } });
  const key = w.id;

  return (
    <div className={`panel${leaving ? ' leaving' : ''}`} aria-live="polite">
      <div className="top" key={'t' + key}>
        <span {...cls(0)}>{w.kind.toUpperCase()}</span>
        <span {...cls(0)}>{String(Math.max(idx, 0) + 1).padStart(2, '0')} / {String(shelf.length).padStart(2, '0')}</span>
      </div>
      <h1 key={'h' + key} {...cls(0)}>{w.title.toLowerCase()}</h1>
      <p key={'m' + key} {...cls(90, 'meta')}>
        {[w.genre, w.bpm + ' bpm', w.key, fmt(w.durationSec)].join('  ·  ')}
      </p>
      <p key={'n' + key} {...cls(170, 'note')}>{w.note ?? ''}</p>
      <div className="ctl">
        <button className="pp" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          <svg className="i1" width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2 16 9 4 16z" fill="#0B0B0A" /></svg>
          <svg className="i2" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3.5" height="12" fill="#0B0B0A" /><rect x="8.5" y="1" width="3.5" height="12" fill="#0B0B0A" /></svg>
        </button>
        <div className="modes" role="group" aria-label="Listen" style={{ visibility: song ? 'visible' : 'hidden' }}>
          <button aria-pressed={mode === 'hook'} onClick={() => setMode('hook')}>hook</button>
          <button aria-pressed={mode === 'full'} onClick={() => setMode('full')}>full</button>
        </div>
        <span className="tl">{song && mode === 'hook' ? `${fmt(w.hook!.start)}–${fmt(w.hook!.end)}` : fmt(w.durationSec)}</span>
      </div>
      <Wave w={w} mode={song ? mode : 'full'} />
    </div>
  );
}
