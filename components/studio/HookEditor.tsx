'use client';
import { useRef } from 'react';
import { fmt } from '@/lib/format';

const BARS = 100;
const MIN_GAP = 3;

/** waveform with two draggable markers (pointer or ←/→ keys) and a preview button */
export function HookEditor({ peaks, duration, audioUrl, hook, onChange }: {
  peaks: number[]; duration: number; audioUrl: string; hook: { start: number; end: number }; onChange: (h: { start: number; end: number }) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const stop = useRef<ReturnType<typeof setInterval> | null>(null);
  const per = peaks.length / BARS;
  const pct = (t: number) => (t / duration) * 100;

  const set = (edge: 'start' | 'end', t: number) => {
    t = Math.round(t * 10) / 10;
    if (edge === 'start') onChange({ start: Math.max(0, Math.min(t, hook.end - MIN_GAP)), end: hook.end });
    else onChange({ start: hook.start, end: Math.min(duration, Math.max(t, hook.start + MIN_GAP)) });
  };
  const drag = (edge: 'start' | 'end') => (e: React.PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const r = box.current!.getBoundingClientRect();
      set(edge, Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * duration);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', () => el.removeEventListener('pointermove', move), { once: true });
  };
  const key = (edge: 'start' | 'end') => (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); set(edge, hook[edge] + d * (e.shiftKey ? 5 : 0.5)); }
  };
  const preview = () => {
    const a = audio.current!;
    if (stop.current) clearInterval(stop.current);
    if (!a.paused) { a.pause(); return; }
    a.currentTime = hook.start;
    a.play();
    stop.current = setInterval(() => { if (a.currentTime >= hook.end || a.paused) { a.pause(); if (stop.current) clearInterval(stop.current); } }, 50);
  };

  return (
    <div className="f wide">
      <span className="lab">hook · drag the markers (←/→ to nudge, shift for 5 s)</span>
      <div className="hookbox" ref={box}>
        <div className="bars" aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => {
            let m = 0;
            for (let k = Math.floor(i * per); k < Math.floor((i + 1) * per); k++) m = Math.max(m, peaks[k] ?? 0);
            const t = ((i + 0.5) / BARS) * duration;
            return <span key={i} className={t >= hook.start && t <= hook.end ? 'in' : ''} style={{ height: 4 + m * 76 }} />;
          })}
        </div>
        {(['start', 'end'] as const).map((edge) => (
          <div key={edge} className="h" role="slider" tabIndex={0} aria-label={`Hook ${edge}`} aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(hook[edge])}
            style={{ left: pct(hook[edge]) + '%' }} onPointerDown={drag(edge)} onKeyDown={key(edge)} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <button type="button" className="btn ghost sm" onClick={preview}>preview hook</button>
        <span style={{ color: 'var(--soft)', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>{fmt(hook.start)} – {fmt(hook.end)} · {Math.round(hook.end - hook.start)} s</span>
      </div>
      <audio ref={audio} src={audioUrl} preload="none" />
    </div>
  );
}
