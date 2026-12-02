// Generates sample audio (public/audio/*.wav) and data/works.json for local development.
// Run: npm run samples
// Real works come from the studio later; this only exists so the front-end has something real to play.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SR = 22050;
const OUT = path.join(process.cwd(), 'public', 'audio');
mkdirSync(OUT, { recursive: true });
mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });

const ROOT = { C: 0, 'C♯': 1, 'D♭': 1, D: 2, 'D♯': 3, 'E♭': 3, E: 4, F: 5, 'F♯': 6, 'G♭': 6, G: 7, 'G♯': 8, 'A♭': 8, A: 9, 'A♯': 10, 'B♭': 10, B: 11 };

// duration is kept short so the repo stays small
const W = [
  { title: 'Neon Lull', kind: 'song', genre: 'synthpop', bpm: 112, key: 'F♯ min', dur: 90, hook: [36, 52], note: 'Built around one synth line that refused to resolve.', year: 2025,
    cover: { seed: 3, bg: '#1C2233', c1: '#55658F', c2: '#C2A15A', c3: '#D8D2C4', circle: { cx: 38, cy: 42, r: 26 }, square: { x: 56, y: 14, s: 22, rot: 12 }, triangle: [[58, 78], [74, 50], [90, 78]] }, mood: { relaxed: 0.62, sad: 0.4, happy: 0.35, danceable: 0.55, aggressive: 0.08 } },
  { title: 'Glass Hours', kind: 'sketch', genre: 'synthpop', bpm: 120, key: 'A min', dur: 36, note: 'A verse idea, still looking for its chorus.', year: 2025,
    cover: { seed: 11, bg: '#1A222A', c1: '#7A879E', c2: '#D8D2C4', c3: '#55658F', circle: { cx: 50, cy: 50, r: 32 }, square: { x: 60, y: 60, s: 18, rot: 45 }, triangle: [[40, 30], [50, 12], [60, 30]] }, mood: { relaxed: 0.7, sad: 0.3, happy: 0.3, danceable: 0.4, aggressive: 0.05 } },
  { title: 'Static Bloom', kind: 'song', genre: 'r&b', bpm: 84, key: 'D♭ maj', dur: 96, hook: [38, 56], note: 'Slow, close-mic, mostly Rhodes and breath.', year: 2024,
    cover: { seed: 7, bg: '#2A1A1A', c1: '#A9554A', c2: '#D8D2C4', c3: '#5A2E28', circle: { cx: 66, cy: 62, r: 20 }, square: { x: 18, y: 16, s: 40, rot: -8 }, triangle: [[14, 86], [30, 58], [46, 86]] }, mood: { relaxed: 0.5, sad: 0.55, happy: 0.2, danceable: 0.45, aggressive: 0.1 } },
  { title: 'After Signal', kind: 'motif', genre: 'electronic', bpm: 128, key: 'G min', dur: 14, note: 'Fourteen seconds of arpeggio.', year: 2025,
    cover: { seed: 5, bg: '#24211A', c1: '#A9554A', c2: '#C2A15A', c3: '#D8D2C4', circle: { cx: 78, cy: 24, r: 12 }, square: { x: 12, y: 12, s: 16, rot: 0 }, triangle: [[10, 88], [46, 20], [82, 88]] }, mood: { relaxed: 0.2, sad: 0.2, happy: 0.4, danceable: 0.7, aggressive: 0.3 } },
  { title: 'Soft Machine', kind: 'song', genre: 'r&b', bpm: 92, key: 'E♭ maj', dur: 90, hook: [34, 50], note: 'Warm bass, drum machine, a hook in falsetto.', year: 2024,
    cover: { seed: 13, bg: '#261F18', c1: '#B07A4F', c2: '#C2A15A', c3: '#D8D2C4', circle: { cx: 34, cy: 66, r: 24 }, square: { x: 58, y: 52, s: 26, rot: -18 }, triangle: [[60, 40], [72, 18], [84, 40]] }, mood: { relaxed: 0.3, sad: 0.15, happy: 0.55, danceable: 0.75, aggressive: 0.1 } },
  { title: 'Low Orbit', kind: 'sketch', genre: 'ambient pop', bpm: 76, key: 'C maj', dur: 40, note: 'Pads first; the drums never arrived.', year: 2023,
    cover: { seed: 17, bg: '#141417', c1: '#55658F', c2: '#7A879E', c3: '#D8D2C4', circle: { cx: 50, cy: 58, r: 36 }, square: { x: 20, y: 18, s: 8, rot: 20 }, triangle: [[70, 22], [76, 12], [82, 22]] }, mood: { relaxed: 0.85, sad: 0.35, happy: 0.3, danceable: 0.15, aggressive: 0.02 } },
  { title: 'Red Room', kind: 'motif', genre: 'dark pop', bpm: 100, key: 'C min', dur: 10, note: 'A riff for something darker.', year: 2025,
    cover: { seed: 19, bg: '#1C1312', c1: '#5A2E28', c2: '#D8D2C4', c3: '#A9554A', circle: { cx: 26, cy: 28, r: 14 }, square: { x: 30, y: 30, s: 44, rot: 6 }, triangle: [[52, 88], [66, 64], [80, 88]] }, mood: { relaxed: 0.1, sad: 0.5, happy: 0.1, danceable: 0.3, aggressive: 0.6 } },
  { title: 'Daylight Copy', kind: 'song', genre: 'indie pop', bpm: 118, key: 'D maj', dur: 84, hook: [32, 48], note: 'Bright guitars, written in an afternoon.', year: 2023,
    cover: { seed: 23, bg: '#DAD4C7', c1: '#C2A15A', c2: '#55658F', c3: '#A9554A', circle: { cx: 64, cy: 36, r: 22 }, square: { x: 52, y: 58, s: 20, rot: -30 }, triangle: [[12, 80], [28, 52], [44, 80]] }, mood: { relaxed: 0.25, sad: 0.1, happy: 0.8, danceable: 0.65, aggressive: 0.1 } },
];

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const ID = (i) => 'sample' + String(i + 1).padStart(4, '0');

// loudness shape of a song: verse, pre, chorus, verse, chorus, outro
const songEnv = (t) => (t < 0.08 ? 0.3 : t < 0.28 ? 0.55 : t < 0.4 ? 0.7 : t < 0.58 ? 1 : t < 0.76 ? 0.6 : t < 0.9 ? 1 : 0.4);

function render(w) {
  const n = Math.floor(w.dur * SR);
  const buf = new Float32Array(n);
  const [rn, q] = w.key.split(' ');
  const minor = q === 'min';
  const root = 48 + ROOT[rn];
  const prog = minor ? [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]] : [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];
  const PAT = [0, 2, 1, 3, 2, 1, 0, 2];
  const sd = 60 / w.bpm / 2;
  const env = (t) => (w.kind === 'song' ? songEnv(t / w.dur) : 0.5 + 0.5 * Math.sin((t / w.dur) * Math.PI));

  const tri = (p) => 4 * Math.abs(p - Math.floor(p + 0.5)) - 1;
  const note = (m, t0, dur, type, lvl) => {
    const f = 440 * 2 ** ((m - 69) / 12);
    const s = Math.floor(t0 * SR), e = Math.min(n, Math.floor((t0 + dur) * SR));
    for (let i = s; i < e; i++) {
      const t = (i - s) / SR;
      const a = Math.min(1, t / 0.012) * Math.exp((-4.5 * t) / dur) * Math.max(0, 1 - t / dur);
      const p = f * (i / SR);
      buf[i] += (type === 'tri' ? tri(p) : Math.sin(2 * Math.PI * p)) * a * lvl * env(t0);
    }
  };

  for (let step = 0, t = 0; t < w.dur; step++, t += sd) {
    const ch = prog[Math.floor(step / 8) % 4];
    const tones = [ch[0], ch[1], ch[2], ch[0] + 12];
    note(root + 12 + tones[PAT[step % 8]], t, sd * 1.7, 'tri', 0.22);
    if (w.kind !== 'motif' && step % 8 === 0) {
      note(root - 12 + ch[0], t, sd * 7, 'sin', 0.5);
      ch.forEach((c) => note(root + c, t, sd * 8, 'sin', 0.08));
    }
    // a soft kick on the beat for songs in their loud sections, so hooks feel different
    if (w.kind === 'song' && step % 2 === 0 && env(t) > 0.9) note(root - 24, t, sd * 0.9, 'sin', 0.6);
  }

  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(buf[i]));
  const g = 0.8 / (max || 1);
  const pcm = new Int16Array(n);
  for (let i = 0; i < n; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(buf[i] * g * 32767)));

  // 200 buckets of RMS, normalised 0–1
  const B = 200, per = Math.floor(n / B), peaks = [];
  for (let b = 0; b < B; b++) {
    let sum = 0;
    for (let i = b * per; i < (b + 1) * per; i++) sum += (pcm[i] / 32767) ** 2;
    peaks.push(Math.sqrt(sum / per));
  }
  const pm = Math.max(...peaks) || 1;
  return { pcm, peaks: peaks.map((p) => Math.round((p / pm) * 1000) / 1000) };
}

function wav(pcm) {
  const data = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const works = W.map((w, i) => {
  const slug = slugify(w.title);
  const { pcm, peaks } = render(w);
  writeFileSync(path.join(OUT, slug + '.wav'), wav(pcm));
  const out = {
    id: ID(i), slug, title: w.title, kind: w.kind, genre: w.genre, bpm: w.bpm, key: w.key,
    durationSec: w.dur, note: w.note, year: w.year,
    ...(w.hook ? { hook: { start: w.hook[0], end: w.hook[1] } } : {}),
    audioUrl: `/audio/${slug}.wav`, peaks,
    cover: w.cover, mood: w.mood, visibility: 'shelf', order: i, createdAt: `2025-0${(i % 9) + 1}-12T10:00:00.000Z`,
  };
  console.log('rendered', slug, w.dur + 's');
  return out;
});

// one unlisted work so /w/[slug] link-only and hidden behaviour can be checked
works.push({
  ...works[1], id: ID(8), slug: 'unlisted-demo', title: 'Unlisted Demo', visibility: 'link', order: 8,
});
works.push({
  ...works[6], id: ID(9), slug: 'hidden-demo', title: 'Hidden Demo', visibility: 'hidden', order: 9,
});

writeFileSync(path.join(process.cwd(), 'data', 'works.json'), JSON.stringify(works, null, 2));
console.log('wrote data/works.json');
