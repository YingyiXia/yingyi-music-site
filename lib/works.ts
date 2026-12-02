import 'server-only';
import { readWorks } from './store';
import type { PublicWork, Work } from './types';

function strip(w: Work): PublicWork {
  const { mood: _mood, ...rest } = w;
  return rest;
}

export async function getShelfWorks(): Promise<PublicWork[]> {
  return (await readWorks()).filter((w) => w.visibility === 'shelf').map(strip);
}

/** shelf + link works resolve by slug; hidden never does */
export async function getWorkBySlug(slug: string): Promise<PublicWork | null> {
  const w = (await readWorks()).find((x) => x.slug === slug);
  return w && w.visibility !== 'hidden' ? strip(w) : null;
}
