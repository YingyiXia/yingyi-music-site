import 'server-only';
import type { CoverParams, Kind, Visibility, Work } from '@/lib/types';

const KINDS: Kind[] = ['song', 'demo', 'motif'];
const VIS: Visibility[] = ['shelf', 'link', 'hidden'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const okUrl = (v: unknown) => typeof v === 'string' && v.length < 2048 && (/^https:\/\//.test(v) || /^\/uploads\/[\w.-]+$/.test(v));

export class Invalid extends Error {}
const bad = (m: string): never => {
  throw new Invalid(m);
};

function cover(c: any): CoverParams {
  if (!c || typeof c !== 'object') bad('cover missing');
  for (const k of ['bg', 'c1', 'c2', 'c3']) if (!HEX.test(c[k])) bad(`cover.${k}`);
  const circle = { cx: num(c.circle?.cx, -50, 150), cy: num(c.circle?.cy, -50, 150), r: num(c.circle?.r, 0, 100) };
  const sq = { x: num(c.square?.x, -50, 150), y: num(c.square?.y, -50, 150), s: num(c.square?.s, 0, 150), rot: num(c.square?.rot, -360, 360) };
  if (Object.values(circle).includes(null as never) || Object.values(sq).includes(null as never)) bad('cover shapes');
  const tri = c.triangle;
  if (!Array.isArray(tri) || tri.length !== 3 || tri.some((p: any) => !Array.isArray(p) || num(p[0], -50, 150) === null || num(p[1], -50, 150) === null)) bad('cover.triangle');
  return { seed: num(c.seed, 0, 2 ** 32) ?? 0, bg: c.bg, c1: c.c1, c2: c.c2, c3: c.c3, circle: circle as any, square: sq as any, triangle: tri.map((p: number[]) => [p[0], p[1]]) };
}

/** Whitelists and checks everything the studio form can send. Server-owned fields are not accepted. */
export function parseWorkInput(i: any): Omit<Work, 'id' | 'slug' | 'order' | 'createdAt'> {
  if (!i || typeof i !== 'object') bad('body');
  const title = typeof i.title === 'string' ? i.title.trim() : '';
  if (!title || title.length > 120) bad('title');
  if (!KINDS.includes(i.kind)) bad('kind');
  if (!VIS.includes(i.visibility)) bad('visibility');
  const genre = typeof i.genre === 'string' ? i.genre.trim().toLowerCase().slice(0, 60) : '';
  const bpm = num(i.bpm, 20, 300) ?? bad('bpm');
  const key = typeof i.key === 'string' ? i.key.trim().slice(0, 12) : bad('key');
  const durationSec = num(i.durationSec, 0.5, 3600) ?? bad('durationSec');
  if (!okUrl(i.audioUrl)) bad('audioUrl');
  if (i.coverImageUrl != null && i.coverImageUrl !== '' && !okUrl(i.coverImageUrl)) bad('coverImageUrl');
  if (!Array.isArray(i.peaks) || i.peaks.length < 10 || i.peaks.length > 400 || i.peaks.some((p: unknown) => num(p, 0, 1) === null)) bad('peaks');
  const note = typeof i.note === 'string' && i.note.trim() ? i.note.trim().slice(0, 300) : undefined;
  const year = i.year == null || i.year === '' ? undefined : (num(i.year, 1900, 2100) ?? bad('year'));
  let hook: Work['hook'];
  if ((i.kind === 'song' || i.kind === 'demo') && i.hook) {
    const s = num(i.hook.start, 0, durationSec), e = num(i.hook.end, 0, durationSec);
    if (s === null || e === null || e - s < 1) bad('hook');
    hook = { start: s as number, end: e as number };
  }
  const mood: Record<string, number> = {};
  if (i.mood && typeof i.mood === 'object') for (const [k, v] of Object.entries(i.mood)) if (num(v, 0, 1) !== null && k.length < 24) mood[k] = v as number;

  return {
    title, kind: i.kind, genre, bpm: Math.round(bpm), key, durationSec, note, year, hook,
    audioUrl: i.audioUrl, peaks: i.peaks.map((p: number) => Math.round(p * 1000) / 1000),
    cover: cover(i.cover), coverImageUrl: i.coverImageUrl || undefined, mood, visibility: i.visibility,
  };
}

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled';

export function uniqueSlug(title: string, taken: string[]) {
  const base = slugify(title);
  let s = base, n = 2;
  while (taken.includes(s)) s = `${base}-${n++}`;
  return s;
}
