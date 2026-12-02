import type { CoverParams } from './types';

export const PALETTE = {
  ochre: '#C2A15A', brick: '#A9554A', slate: '#55658F', rust: '#B07A4F',
  steel: '#7A879E', bone: '#D8D2C4', oxblood: '#5A2E28', paper: '#DAD4C7',
} as const;
// darkest first
export const GROUNDS = ['#141417', '#1C1312', '#1A222A', '#1C2233', '#24211A', '#261F18', '#2A1A1A'];
export const ALL_COLOURS: string[] = [...Object.values(PALETTE), ...GROUNDS];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const round = (v: number) => Math.round(v * 10) / 10;

/** Same seed + mood → same cover. The strongest mood picks the dominant shape. */
export function generateCover(mood: Record<string, number>, seed: number): CoverParams {
  const r = rng(seed);
  const m = (k: string) => mood[k] ?? 0;

  const groups = {
    circle: Math.max(m('relaxed'), m('sad'), m('calm')),
    square: Math.max(m('aggressive'), m('tense'), m('dark')),
    triangle: Math.max(m('happy'), m('danceable'), m('energetic')),
  };
  const dominant = (Object.entries(groups).sort((a, b) => b[1] - a[1])[0][0] || 'circle') as 'circle' | 'square' | 'triangle';

  const energy = clamp(0.4 * m('danceable') + 0.35 * m('aggressive') + 0.25 * m('happy') + 0.15, 0, 1);
  const valence = clamp((m('happy') + (1 - m('sad'))) / 2, 0, 1);

  // lower valence → darker ground; very bright works may sit on paper
  let bg = GROUNDS[clamp(Math.round(valence * (GROUNDS.length - 1) + (r() - 0.5) * 2), 0, GROUNDS.length - 1)];
  if (valence > 0.8 && r() > 0.5) bg = PALETTE.paper;

  const pool = Object.values(PALETTE).filter((c) => c !== bg && !(bg === PALETTE.paper && c === PALETTE.bone));
  const pick = () => pool.splice(Math.floor(r() * pool.length), 1)[0];
  const [c1, c2, c3] = [pick(), pick(), pick()];

  const scale = 0.8 + energy * 0.4;
  const big = (lo: number, hi: number) => (lo + r() * (hi - lo)) * scale;
  const small = (lo: number, hi: number) => lo + r() * (hi - lo);
  const rot = () => round((r() > 0.5 ? 1 : -1) * (4 + energy * 40 * r()));

  const cr = dominant === 'circle' ? big(20, 32) : small(8, 15);
  const circle = { cx: round(cr + r() * (100 - 2 * cr)), cy: round(cr + r() * (100 - 2 * cr)), r: round(cr) };

  const ss = dominant === 'square' ? big(28, 42) : small(12, 20);
  const square = { x: round(r() * (100 - ss)), y: round(r() * (100 - ss)), s: round(ss), rot: dominant === 'square' ? rot() : round(r() * 30 - 15) };

  const ts = dominant === 'triangle' ? big(34, 48) : small(14, 24);
  const tx = ts / 2 + r() * (100 - ts), ty = ts / 2 + r() * (100 - ts);
  const triangle: [number, number][] = [
    [round(tx - ts / 2), round(ty + ts * 0.4)],
    [round(tx), round(ty - ts * 0.5)],
    [round(tx + ts / 2), round(ty + ts * 0.4)],
  ];

  return { seed, bg, c1, c2, c3, circle, square, triangle };
}

export function newSeed() {
  return Math.floor(Math.random() * 2 ** 31);
}
