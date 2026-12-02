'use client';

import { useRef } from 'react';
import { usePlayer, usePos } from './PlayerProvider';
import { Cover } from './Cover';
import { fmt } from '@/lib/format';

export function BottomPlayer() {
  const { sel, playing, toggle, seek, queue, mode, volume, setVolume } = usePlayer();
  const bar = useRef<HTMLDivElement>(null);
  const pos = usePos((p) => p);
  const dur = sel?.durationSec ?? 0;

  const at = (x: number) => {
    const r = bar.current!.getBoundingClientRect();
    seek(((x - r.left) / r.width) * dur);
  };
  const down = (e: React.PointerEvent) => {
    if (!sel) return;
    const el = bar.current!;
    el.setPointerCapture(e.pointerId);
    at(e.clientX);
    const mv = (ev: PointerEvent) => at(ev.clientX);
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', () => el.removeEventListener('pointermove', mv), { once: true });
  };
  const sub = queue ? `hooks ${queue.i + 1} / ${queue.ids.length}` : sel ? (sel.kind === 'song' ? mode : sel.kind) : '';

  return (
    <footer className="player pad">
      <div className="mini">{sel && <Cover cover={sel.cover} imageUrl={sel.coverImageUrl} />}</div>
      <div className="pt"><span>{sel?.title.toLowerCase()}</span><small>{sub}</small></div>
      <button className="pp sm" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
        <svg className="i1" width="12" height="12" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2 16 9 4 16z" /></svg>
        <svg className="i2" width="11" height="11" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1" width="3.5" height="12" /><rect x="8.5" y="1" width="3.5" height="12" /></svg>
      </button>
      <div className="prog">
        <span>{fmt(pos)}</span>
        <div
          className="bar"
          ref={bar}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(pos)}
          tabIndex={0}
          onPointerDown={down}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') seek(pos + 5);
            else if (e.key === 'ArrowLeft') seek(pos - 5);
          }}
        >
          <b style={{ width: dur ? (pos / dur) * 100 + '%' : 0 }} />
        </div>
        <span>{fmt(dur)}</span>
      </div>
      <input className="vol" type="range" min={0} max={1} step={0.01} value={volume} aria-label="Volume" onChange={(e) => setVolume(+e.target.value)} />
    </footer>
  );
}
