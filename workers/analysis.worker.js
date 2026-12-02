/* Runs in the browser, off the main thread. Essentia.js (AGPL-3.0) does BPM + key;
   mood scores are estimated from those plus loudness/brightness (see estimateMood).
   Served from /essentia/ next to the wasm: scripts/copy-assets.mjs copies this file there. */
/* the web build of Essentia's glue hardcodes a page environment; give it just enough to locate its .wasm */
self.document = { currentScript: { src: self.location.href }, title: '' };
self.window = self;
importScripts('essentia-wasm.web.js', 'essentia.js-core.js');

const SR = 44100;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let essentia = null;

const ready = EssentiaWASM().then((mod) => {
  essentia = new Essentia(mod);
});

function peaksOf(pcm, buckets) {
  const per = Math.max(1, Math.floor(pcm.length / buckets));
  const out = [];
  for (let b = 0; b < buckets; b++) {
    let s = 0;
    const from = b * per, to = Math.min(pcm.length, from + per);
    for (let i = from; i < to; i++) s += pcm[i] * pcm[i];
    out.push(Math.sqrt(s / Math.max(1, to - from)));
  }
  const m = Math.max(...out) || 1;
  return out.map((v) => Math.round((v / m) * 1000) / 1000);
}

/* highest-energy window (16 s) that starts after the first 20 s */
function suggestHook(pcm, dur) {
  const WIN = 16, START = 20;
  if (dur < START + WIN) return null;
  const hop = 0.5, n = Math.floor(dur / hop);
  const e = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    let s = 0;
    const from = Math.floor(k * hop * SR), to = Math.min(pcm.length, Math.floor((k + 1) * hop * SR));
    for (let i = from; i < to; i++) s += pcm[i] * pcm[i];
    e[k] = s;
  }
  const w = Math.floor(WIN / hop);
  let best = -1, bestAt = Math.floor(START / hop), sum = 0;
  for (let k = 0; k < w; k++) sum += e[k + bestAt] || 0;
  for (let k = bestAt; k + w <= n; k++) {
    if (k > bestAt) sum += e[k + w - 1] - e[k - 1];
    if (sum > best) { best = sum; bestAt = k; }
  }
  const start = Math.round(bestAt * hop);
  return { start, end: Math.min(Math.round(dur), start + WIN) };
}

function noteName(key, scale) {
  const k = key.replace('#', '♯').replace(/b$/, '♭');
  return `${k} ${scale === 'minor' ? 'min' : 'maj'}`;
}

/* NOTE: heuristic stand-in for Essentia's TF mood models (not bundled): tempo, mode,
   loudness and brightness → 0–1 scores for the five moods the cover generator reads. */
function estimateMood({ bpm, scale, dance, rmsDb, zcr }) {
  const energy = clamp((rmsDb + 34) / 24);
  const bright = clamp(zcr / 0.15);
  const tempo = clamp((bpm - 60) / 100);
  const major = scale === 'major' ? 1 : 0;
  const r = (v) => Math.round(clamp(v) * 100) / 100;
  return {
    relaxed: r(1 - 0.55 * energy - 0.45 * tempo),
    sad: r(0.55 * (1 - major) + 0.25 * (1 - tempo) + 0.2 * (1 - bright)),
    happy: r(0.4 * major + 0.3 * tempo + 0.15 * bright + 0.15 * energy),
    danceable: r(clamp(dance / 3) * 0.7 + 0.3 * tempo),
    aggressive: r(0.5 * energy * bright + 0.3 * (1 - major) * energy + 0.2 * tempo * energy),
  };
}

function suggestGenre(bpm, m) {
  if (m.aggressive > 0.4) return 'dark pop';
  if (m.relaxed > 0.6 && bpm < 95) return 'ambient pop';
  if (m.danceable > 0.6 && bpm >= 120) return 'electronic';
  if (bpm >= 75 && bpm <= 100 && m.sad > 0.4) return 'r&b';
  if (m.happy > 0.55) return 'indie pop';
  return 'synthpop';
}

self.onmessage = async (ev) => {
  const { pcm } = ev.data; // mono Float32Array at 44.1 kHz
  try {
    await ready;
    const dur = pcm.length / SR;
    self.postMessage({ type: 'stage', stage: 'peaks' });
    const peaks = peaksOf(pcm, 200);
    const hook = suggestHook(pcm, dur);

    let sq = 0, zc = 0;
    for (let i = 0; i < pcm.length; i++) {
      sq += pcm[i] * pcm[i];
      if (i && (pcm[i] >= 0) !== (pcm[i - 1] >= 0)) zc++;
    }
    const rmsDb = 20 * Math.log10(Math.sqrt(sq / pcm.length) || 1e-6);
    const zcr = zc / pcm.length;

    self.postMessage({ type: 'stage', stage: 'tempo' });
    const vec = essentia.arrayToVector(pcm);
    const bpm = Math.round(essentia.RhythmExtractor2013(vec).bpm);
    self.postMessage({ type: 'stage', stage: 'key' });
    const k = essentia.KeyExtractor(vec);
    let dance = 1;
    try { dance = essentia.Danceability(vec).danceability; } catch (e) {}
    vec.delete();

    const mood = estimateMood({ bpm, scale: k.scale, dance, rmsDb, zcr });
    self.postMessage({ type: 'done', result: { durationSec: Math.round(dur * 10) / 10, peaks, hook, bpm, key: noteName(k.key, k.scale), mood, genre: suggestGenre(bpm, mood) } });
  } catch (e) {
    self.postMessage({ type: 'error', message: String(e && e.message || e) });
  }
};
