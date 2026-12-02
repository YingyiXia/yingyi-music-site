'use client';
import type { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { upload } from '@vercel/blob/client';

const SR = 44100;
export type Stage = 'decode' | 'peaks' | 'tempo' | 'key' | 'normalise' | 'upload';

export interface Analysis {
  durationSec: number;
  peaks: number[];
  hook: { start: number; end: number } | null;
  bpm: number;
  key: string;
  mood: Record<string, number>;
  genre: string;
}

let ff: FFmpeg | null = null;
async function engine() {
  if (ff?.loaded) return ff;
  // loaded from our own origin (public/ffmpeg) so the bundler never touches the worker
  const url = '/ffmpeg/index.js';
  const { FFmpeg: FF } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as { FFmpeg: typeof import('@ffmpeg/ffmpeg').FFmpeg };
  ff = new FF();
  await ff.load({
    classWorkerURL: '/ffmpeg/worker.js',
    coreURL: await toBlobURL('/ffmpeg/ffmpeg-core.js', 'text/javascript'),
    wasmURL: await toBlobURL('/ffmpeg/ffmpeg-core.wasm', 'application/wasm'),
  });
  return ff;
}

async function decode(file: File): Promise<Float32Array> {
  const ctx = new AudioContext({ sampleRate: SR });
  const toMono = (b: AudioBuffer) => {
    const out = new Float32Array(b.length);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < out.length; i++) out[i] += d[i] / b.numberOfChannels;
    }
    return out;
  };
  try {
    return toMono(await ctx.decodeAudioData(await file.arrayBuffer()));
  } catch {
    // e.g. AIFF in Chrome: let ffmpeg turn it into WAV first
    const f = await engine();
    const ext = file.name.split('.').pop() ?? 'bin';
    await f.writeFile(`src.${ext}`, await fetchFile(file));
    await f.exec(['-i', `src.${ext}`, '-ac', '1', '-ar', String(SR), 'src.wav']);
    const wav = (await f.readFile('src.wav')) as Uint8Array;
    await f.deleteFile(`src.${ext}`);
    await f.deleteFile('src.wav');
    return toMono(await ctx.decodeAudioData(wav.buffer.slice(0) as ArrayBuffer));
  } finally {
    ctx.close();
  }
}

export async function analyse(file: File, onStage: (s: Stage) => void): Promise<Analysis> {
  onStage('decode');
  const pcm = await decode(file);
  return new Promise((resolve, reject) => {
    const w = new Worker('/essentia/analysis.worker.js');
    w.onmessage = (e) => {
      if (e.data.type === 'stage') onStage(e.data.stage);
      else if (e.data.type === 'done') { w.terminate(); resolve(e.data.result); }
      else if (e.data.type === 'error') { w.terminate(); reject(new Error(e.data.message)); }
    };
    w.onerror = (e) => { w.terminate(); reject(new Error(e.message || 'analysis worker failed')); };
    w.postMessage({ pcm }, [pcm.buffer]);
  });
}

/** loudnorm to −14 LUFS, MP3 192 kbps. The original is never uploaded. */
export async function normalise(file: File, onProgress: (p: number) => void): Promise<Blob> {
  const f = await engine();
  const ext = file.name.split('.').pop() ?? 'wav';
  const handler = ({ progress }: { progress: number }) => onProgress(Math.min(1, Math.max(0, progress)));
  f.on('progress', handler);
  try {
    await f.writeFile(`in.${ext}`, await fetchFile(file));
    const code = await f.exec(['-i', `in.${ext}`, '-vn', '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', 'out.mp3']);
    if (code !== 0) throw new Error('ffmpeg failed to encode');
    const data = (await f.readFile('out.mp3')) as Uint8Array;
    await f.deleteFile(`in.${ext}`);
    await f.deleteFile('out.mp3');
    return new Blob([data.buffer.slice(0) as ArrayBuffer], { type: 'audio/mpeg' });
  } finally {
    f.off('progress', handler);
  }
}

let mode: 'blob' | 'local' | null = null;
/** Blob client upload with a server-issued token (production); local dev route otherwise. */
export async function uploadFile(blob: Blob, name: string): Promise<string> {
  if (!mode) {
    const r = await fetch('/api/studio/storage');
    if (!r.ok) throw new Error('not signed in');
    mode = (await r.json()).mode;
  }
  if (mode === 'blob') {
    const res = await upload(name, blob, { access: 'public', handleUploadUrl: '/api/studio/upload', contentType: blob.type });
    return res.url;
  }
  const r = await fetch('/api/studio/upload-local', { method: 'POST', headers: { 'content-type': blob.type }, body: blob });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'upload failed');
  return (await r.json()).url;
}

export async function saveWork(work: unknown) {
  const r = await fetch('/api/studio/works', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'upsert', work }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? 'save failed');
  return j.work;
}
