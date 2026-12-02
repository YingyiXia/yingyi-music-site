'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePlayer } from './PlayerProvider';
import { Cover, spineInk } from './Cover';
import { useReducedMotion } from './useReducedMotion';
import type { Kind } from '@/lib/types';

const BASE: Record<Kind, number> = { song: 300, sketch: 220, motif: 150 };
const BASE_MOBILE: Record<Kind, number> = { song: 84, sketch: 62, motif: 42 };

export function Shelf({ rising }: { rising: boolean }) {
  const { shelf, visible, sel, select, step, playingRef, filter } = usePlayer();
  const wrap = useRef<HTMLDivElement>(null);
  const rm = useReducedMotion();
  const [lay, setLay] = useState({ s: 1, sw: 36, mobile: false });

  /* fit the shelf to the available width: shrink heights, then spine width */
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      const mobile = matchMedia('(max-width: 640px)').matches;
      const base = mobile ? BASE_MOBILE : BASE;
      const avail = el.clientWidth;
      const n = visible.length;
      let s = 1;
      let sw = 36;
      for (; s > 0.4; s -= 0.02) {
        sw = Math.max(22, Math.round(36 * Math.min(1, s * 1.3)));
        if ((n - 1) * (sw + 6) + base.song * s * 1.42 + 24 <= avail) break;
      }
      setLay((o) => (o.s === s && o.sw === sw && o.mobile === mobile ? o : { s, sw, mobile }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [visible.length]);

  /* disc: rAF-driven; spins up while playing, decelerates and keeps its angle on pause */
  useEffect(() => {
    if (rm) return;
    let last = performance.now();
    let ang = 0;
    let vel = 0;
    let raf = 0;
    const frame = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      vel += ((playingRef.current ? 45 : 0) - vel) * Math.min(1, dt * 5);
      if (Math.abs(vel) > 0.05) {
        ang = (ang + vel * dt) % 360;
        const d = wrap.current?.querySelector<HTMLElement>('.w.sel .disc i');
        if (d) d.style.transform = `rotate(${ang}deg)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [rm, playingRef]);

  /* swipe the selected cover (touch): it follows the finger, snaps on release */
  const drag = useRef<{ x: number; y: number; dx: number; on: boolean } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLButtonElement>, isSel: boolean) => {
    if (!isSel || e.pointerType === 'mouse') return;
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, on: false };
  };
  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.on && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.transition = 'none';
    }
    if (d.on) {
      d.dx = dx;
      e.currentTarget.style.transform = `translateX(${dx}px)`;
    }
  };
  const onUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    const b = e.currentTarget;
    b.style.transition = '';
    b.style.transform = '';
    if (Math.abs(d.dx) > 48) step(d.dx < 0 ? 1 : -1);
  };

  const base = lay.mobile ? BASE_MOBILE : BASE;
  const ok = new Set(visible.map((w) => w.id));

  return (
    <div className="shelfwrap" ref={wrap}>
      <div className="shelf" role="list" style={{ height: Math.round(base.song * lay.s + 14) }}>
        {shelf.map((w, i) => {
          const isSel = sel?.id === w.id;
          const gone = filter !== 'all' && !ok.has(w.id);
          return (
            <button
              key={w.id}
              role="listitem"
              className={`w${isSel ? ' sel' : ''}${gone ? ' gone' : ''}${rising ? ' rise' : ''}`}
              aria-label={`${w.title}, ${w.kind}`}
              aria-current={isSel || undefined}
              tabIndex={gone ? -1 : 0}
              onClick={() => !isSel && select(w.id, true)}
              onPointerDown={(e) => onDown(e, isSel)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              style={
                {
                  '--h': Math.round(base[w.kind] * lay.s) + 'px',
                  '--sw': lay.sw + 'px',
                  '--c0': w.cover.bg,
                  '--c1': w.cover.c1,
                  '--c2': w.cover.c2,
                  '--fg': spineInk(w.cover.bg),
                  '--d': i * 30 + 'ms',
                } as React.CSSProperties
              }
            >
              <span className="disc"><i /></span>
              <span className="face"><Cover cover={w.cover} imageUrl={w.coverImageUrl} /></span>
              <span className="spine"><i /><b>{w.title.toLowerCase()}</b></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
