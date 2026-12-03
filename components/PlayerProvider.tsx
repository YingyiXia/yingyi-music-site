'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import type { Kind, PublicWork } from '@/lib/types';
import { assetUrl, sitePath } from '@/lib/asset';

export type Mode = 'hook' | 'full';
export type Filter = 'all' | Kind;
export type Intro = 'show' | 'go' | 'done';

const XFADE_MS = 300;
const isSong = (w: PublicWork) => w.kind === 'song' || w.kind === 'demo'; // can carry a hook

/** [start, end] seconds that "playing" covers for this work in this mode */
export function rangeOf(w: PublicWork, mode: Mode): [number, number] {
  return isSong(w) && w.hook && mode === 'hook' ? [w.hook.start, w.hook.end] : [0, w.durationSec];
}

/* ---------- playback clock, kept out of React state so only the readers re-render ---------- */
const clock = { pos: 0, listeners: new Set<() => void>() };
function setClock(p: number) {
  clock.pos = p;
  clock.listeners.forEach((l) => l());
}
export function usePos<T>(select: (pos: number) => T): T {
  return useSyncExternalStore(
    (cb) => {
      clock.listeners.add(cb);
      return () => clock.listeners.delete(cb);
    },
    () => select(clock.pos),
    () => select(0),
  );
}

interface State {
  selId: string;
  mode: Mode;
  playing: boolean;
  queue: { ids: string[]; i: number } | null;
  filter: Filter;
  volume: number;
  extra: PublicWork[];
  intro: Intro;
}

interface Ctx {
  shelf: PublicWork[]; // everything that stands on the shelf (filter not applied)
  visible: PublicWork[]; // after filter
  sel: PublicWork | undefined;
  mode: Mode;
  playing: boolean;
  queue: State['queue'];
  filter: Filter;
  volume: number;
  intro: Intro;
  risen: React.MutableRefObject<boolean>;
  playingRef: React.MutableRefObject<boolean>;
  select: (id: string, manual?: boolean) => void;
  step: (d: number) => void;
  toggle: () => void;
  setMode: (m: Mode) => void;
  seek: (sec: number) => void;
  setFilter: (f: Filter) => void;
  setVolume: (v: number) => void;
  toggleHooks: () => void;
  register: (w: PublicWork) => void;
  setIntro: (i: Intro) => void;
}

const PlayerCtx = createContext<Ctx | null>(null);
export function usePlayer() {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error('usePlayer outside provider');
  return c;
}

export function PlayerProvider({ works, children }: { works: PublicWork[]; children: ReactNode }) {
  const pathname = sitePath(usePathname());
  const [, bump] = useReducer((x: number) => x + 1, 0);

  const S = useRef<State>(null as unknown as State);
  if (S.current === null) {
    const slug = pathname.startsWith('/w/') ? decodeURIComponent(pathname.slice(3)) : null;
    const first = (slug && works.find((w) => w.slug === slug)) || works[0];
    S.current = {
      selId: first?.id ?? '',
      mode: 'hook',
      playing: false,
      queue: null,
      filter: 'all',
      volume: 0.7,
      extra: [],
      intro: pathname === '/' ? 'show' : 'done',
    };
    if (first) clock.pos = rangeOf(first, 'hook')[0];
  }

  const risen = useRef(false);
  const playingRef = useRef(false);
  const audio = useRef<(HTMLAudioElement | null)[]>([null, null]);
  const deckWork = useRef<(string | null)[]>([null, null]);
  const active = useRef(0);
  const fadeTok = useRef(new WeakMap<HTMLAudioElement, number>());

  const all = () => [...works, ...S.current.extra.filter((e) => !works.some((w) => w.id === e.id))];
  const byId = (id: string) => all().find((w) => w.id === id);
  const visibleList = () => {
    const f = S.current.filter;
    return all().filter((w) => f === 'all' || w.kind === f);
  };
  const cur = () => byId(S.current.selId);

  /* ---------- audio helpers ---------- */
  const fade = useCallback((el: HTMLAudioElement, to: number, ms: number, done?: () => void) => {
    const tok = (fadeTok.current.get(el) ?? 0) + 1;
    fadeTok.current.set(el, tok);
    const from = el.volume;
    const t0 = performance.now();
    const tick = () => {
      if (fadeTok.current.get(el) !== tok) return;
      const k = ms <= 0 ? 1 : Math.min(1, (performance.now() - t0) / ms);
      el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) setTimeout(tick, 16);
      else done?.();
    };
    tick();
  }, []);

  const seekEl = (el: HTMLAudioElement, t: number) => {
    try {
      el.currentTime = t;
    } catch {}
    if (el.readyState < 1) {
      el.addEventListener(
        'loadedmetadata',
        () => {
          if (Math.abs(el.currentTime - t) > 0.5) el.currentTime = t;
        },
        { once: true },
      );
    }
  };

  const setPlayingState = (on: boolean) => {
    S.current.playing = on;
    playingRef.current = on;
    document.body.toggleAttribute('data-playing', on);
    bump();
  };

  /** start (or continue) audio for w at pos; crossfades from whatever is sounding */
  const playFrom = useCallback(
    (w: PublicWork, pos: number) => {
      const vol = S.current.volume;
      const a = active.current;
      const here = audio.current[a];
      if (deckWork.current[a] === w.id && here) {
        if (Math.abs(here.currentTime - pos) > 0.05) seekEl(here, pos);
        if (here.paused) here.volume = 0;
        here.play().catch(() => setPlayingState(false));
        fade(here, vol, 200);
        return;
      }
      const n = 1 - a;
      const el = audio.current[n];
      if (!el) return;
      if (deckWork.current[n] !== w.id) {
        el.src = assetUrl(w.audioUrl);
        deckWork.current[n] = w.id;
      }
      seekEl(el, pos);
      el.volume = 0;
      el.play().catch((e) => {
        if (e?.name !== 'AbortError') setPlayingState(false);
      });
      fade(el, vol, XFADE_MS);
      if (here && !here.paused) fade(here, 0, XFADE_MS, () => here.pause());
      active.current = n;
    },
    [fade],
  );

  /* ---------- actions ---------- */
  const stopHooks = () => {
    S.current.queue = null;
  };

  const select = useCallback(
    (id: string, manual = true) => {
      const s = S.current;
      const w = byId(id);
      if (!w) return;
      if (manual && s.queue) stopHooks();
      s.selId = id;
      s.mode = 'hook';
      const pos = rangeOf(w, 'hook')[0];
      setClock(pos);
      if (s.playing) playFrom(w, pos);
      bump();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playFrom, works],
  );

  const setPlaying = useCallback(
    (on: boolean) => {
      const w = cur();
      if (!w) return;
      if (on) {
        const [a, z] = rangeOf(w, S.current.mode);
        let pos = clock.pos;
        if (pos < a || pos >= z - 0.2) pos = a;
        setClock(pos);
        setPlayingState(true);
        playFrom(w, pos);
      } else {
        setPlayingState(false);
        const el = audio.current[active.current];
        if (el) fade(el, 0, 200, () => el.pause());
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playFrom, fade, works],
  );

  const toggle = useCallback(() => {
    if (S.current.queue) stopHooks();
    setPlaying(!S.current.playing);
  }, [setPlaying]);

  const setMode = useCallback(
    (m: Mode) => {
      const w = cur();
      if (!w) return;
      if (S.current.queue) stopHooks();
      S.current.mode = m;
      const pos = rangeOf(w, m)[0];
      setClock(pos);
      const el = audio.current[active.current];
      if (S.current.playing && el && deckWork.current[active.current] === w.id) seekEl(el, pos);
      bump();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [works],
  );

  const seek = useCallback(
    (sec: number) => {
      const w = cur();
      if (!w) return;
      const s = S.current;
      const t = Math.min(w.durationSec - 0.5, Math.max(0, sec));
      if (isSong(w) && w.hook && s.mode === 'hook' && (t < w.hook.start || t >= w.hook.end)) s.mode = 'full';
      if (s.queue) stopHooks();
      setClock(t);
      const el = audio.current[active.current];
      if (el && deckWork.current[active.current] === w.id) seekEl(el, t);
      bump();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [works],
  );

  const setFilter = useCallback(
    (f: Filter) => {
      S.current.filter = f;
      const v = visibleList();
      if (v.length && !v.some((w) => w.id === S.current.selId)) select(v[0].id, true);
      else bump();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [select, works],
  );

  const step = useCallback(
    (d: number) => {
      const v = visibleList();
      const k = v.findIndex((w) => w.id === S.current.selId);
      const n = v[Math.max(0, Math.min(v.length - 1, k + d))];
      if (n && n.id !== S.current.selId) select(n.id, true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [select, works],
  );

  const toggleHooks = useCallback(() => {
    const s = S.current;
    if (s.queue) {
      stopHooks();
      setPlaying(false);
      return;
    }
    const q = visibleList().filter((w) => isSong(w) && w.hook);
    if (!q.length) return;
    s.queue = { ids: q.map((w) => w.id), i: 0 };
    select(q[0].id, false);
    if (!s.playing) setPlaying(true);
    bump();
  }, [select, setPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const setVolume = useCallback(
    (v: number) => {
      S.current.volume = v;
      const el = audio.current[active.current];
      if (el) {
        fadeTok.current.set(el, (fadeTok.current.get(el) ?? 0) + 1);
        el.volume = v;
      }
      bump();
    },
    [],
  );

  const register = useCallback((w: PublicWork) => {
    if (!S.current.extra.some((e) => e.id === w.id)) {
      S.current.extra = [...S.current.extra, w];
      bump();
    }
  }, []);

  const setIntro = useCallback((i: Intro) => {
    S.current.intro = i;
    bump();
  }, []);

  /* ---------- engine clock: timers, not rAF, so hooks keep moving in a background tab ---------- */
  useEffect(() => {
    const finish = () => {
      const w = cur();
      const s = S.current;
      setPlaying(false);
      if (w) setClock(rangeOf(w, s.mode)[0]);
      if (s.queue) stopHooks();
      bump();
    };
    const id = setInterval(() => {
      const s = S.current;
      if (!s.playing) return;
      const w = cur();
      const el = audio.current[active.current];
      if (!w || !el) return;
      const pos = el.currentTime;
      setClock(pos);
      const z = rangeOf(w, s.mode)[1];
      if (s.queue && s.queue.i < s.queue.ids.length - 1) {
        if (pos >= z - XFADE_MS / 1000) {
          s.queue = { ...s.queue, i: s.queue.i + 1 };
          select(s.queue.ids[s.queue.i], false);
        }
      } else if (pos >= z - 0.05 || el.ended) finish();
    }, 50);
    return () => clearInterval(id);
  }, [select, setPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (S.current.intro !== 'done') return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input,textarea,select,.bar')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === ' ' && !t?.closest('button,a')) {
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [step, toggle]);

  const s = S.current;
  const value: Ctx = {
    shelf: all().filter((w) => w.visibility === 'shelf' || s.extra.some((e) => e.id === w.id)),
    visible: visibleList(),
    sel: cur(),
    mode: s.mode,
    playing: s.playing,
    queue: s.queue,
    filter: s.filter,
    volume: s.volume,
    intro: s.intro,
    risen,
    playingRef,
    select,
    step,
    toggle,
    setMode,
    seek,
    setFilter,
    setVolume,
    toggleHooks,
    register,
    setIntro,
  };
  const ctx = useMemo(() => value, [value.sel, value.mode, value.playing, value.queue, value.filter, value.volume, value.intro, value.shelf.length, value.select, value.step, value.toggle]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <PlayerCtx.Provider value={ctx}>
      {children}
      {[0, 1].map((i) => (
        <audio
          key={i}
          ref={(el) => {
            audio.current[i] = el;
          }}
          preload="none"
          onError={() => {
            if (i === active.current && S.current.playing) setPlayingState(false);
          }}
        />
      ))}
    </PlayerCtx.Provider>
  );
}
