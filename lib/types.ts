export type Kind = 'song' | 'sketch' | 'motif';
export type Visibility = 'shelf' | 'link' | 'hidden';

export interface CoverParams {
  seed: number;
  bg: string;
  c1: string;
  c2: string;
  c3: string;
  circle: { cx: number; cy: number; r: number };
  square: { x: number; y: number; s: number; rot: number };
  triangle: [number, number][];
}

export interface Work {
  id: string;
  slug: string;
  title: string;
  kind: Kind;
  genre: string;
  bpm: number;
  key: string;
  durationSec: number;
  note?: string;
  year?: number;
  hook?: { start: number; end: number };
  audioUrl: string;
  peaks: number[];
  cover: CoverParams;
  coverImageUrl?: string;
  mood: Record<string, number>;
  visibility: Visibility;
  order: number;
  createdAt: string;
}

/** What the public client receives: no mood scores. */
export type PublicWork = Omit<Work, 'mood'>;
