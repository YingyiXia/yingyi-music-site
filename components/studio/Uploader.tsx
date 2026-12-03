'use client';
import { useRef, useState } from 'react';
import { WorkForm, type Draft } from './WorkForm';
import { analyse, normalise, uploadFile, type Stage } from '@/lib/studio/pipeline';
import { generateCover, newSeed } from '@/lib/cover';

const STEPS: [string, Stage[]][] = [
  ['Reading the file', ['decode']],
  ['Finding tempo, key and mood', ['peaks', 'tempo', 'key']],
  ['Normalising loudness and encoding MP3', ['normalise']],
  ['Uploading', ['upload']],
];

export function Uploader() {
  const [stage, setStage] = useState<Stage | null>(null);
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const run = async (file: File) => {
    setErr('');
    try {
      const a = await analyse(file, setStage);
      setStage('normalise');
      const mp3 = await normalise(file, setPct);
      setStage('upload');
      const base = file.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').toLowerCase() || 'track';
      const audioUrl = await uploadFile(mp3, `audio/${base}.mp3`);
      const kind = a.durationSec >= 60 ? 'song' : a.durationSec >= 15 ? 'demo' : 'motif';
      setDraft({
        title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim(),
        kind, genre: a.genre, bpm: a.bpm, key: a.key, durationSec: a.durationSec,
        hook: kind === 'song' || kind === 'demo' ? (a.hook ?? undefined) : undefined,
        audioUrl, peaks: a.peaks, mood: a.mood, cover: generateCover(a.mood, newSeed()), visibility: 'hidden',
      });
      setStage(null);
    } catch (e) {
      setErr((e as Error).message || 'Something went wrong.');
      setStage(null);
    }
  };

  if (draft) return <WorkForm initial={draft} isNew />;

  if (stage) {
    const at = STEPS.findIndex(([, s]) => s.includes(stage));
    return (
      <ol className="steps" aria-live="polite">
        {STEPS.map(([label], i) => (
          <li key={label} data-s={i < at ? 'done' : i === at ? 'active' : ''}>
            {label}{i === at && stage === 'normalise' ? ` — ${Math.round(pct * 100)}%` : ''}
          </li>
        ))}
        <li style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>Everything runs in this browser; only the MP3 leaves your machine.</li>
      </ol>
    );
  }

  return (
    <>
      <div
        className="drop" data-over={over} role="button" tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) run(f); }}
      >
        Choose or drop a WAV, MP3 or AIFF
        <small>New works start hidden; set visibility when you save.</small>
      </div>
      <input ref={input} type="file" accept=".wav,.mp3,.aif,.aiff,audio/*" hidden onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
      {err && <p className="err" role="alert">{err}</p>}
    </>
  );
}
