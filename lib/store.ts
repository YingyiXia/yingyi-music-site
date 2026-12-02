import 'server-only';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { unstable_cache, revalidatePath, revalidateTag } from 'next/cache';
import { del, list, put } from '@vercel/blob';
import type { Work } from './types';

/**
 * Production: works.json + audio live in Vercel Blob (BLOB_READ_WRITE_TOKEN).
 * Local dev without a token: data/works.json + public/uploads, so the studio runs offline.
 */
export const usesBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const LOCAL_FILE = path.join(process.cwd(), 'data', 'works.json');
export const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

const sortWorks = (w: Work[]) => [...w].sort((a, b) => a.order - b.order);

async function readBlob(): Promise<Work[]> {
  const { blobs } = await list({ prefix: 'works.json', limit: 5 });
  const hit = blobs.find((b) => b.pathname === 'works.json');
  if (!hit) return [];
  const res = await fetch(`${hit.url}?v=${new Date(hit.uploadedAt).getTime()}`, { cache: 'no-store' });
  return res.ok ? ((await res.json()) as Work[]) : [];
}
const readBlobCached = unstable_cache(readBlob, ['works-manifest'], { tags: ['works'] });

async function readLocal(): Promise<Work[]> {
  try {
    return JSON.parse(await readFile(LOCAL_FILE, 'utf8')) as Work[];
  } catch {
    return [];
  }
}

export async function readWorks(): Promise<Work[]> {
  return sortWorks(usesBlob ? await readBlobCached() : await readLocal());
}

/** studio reads must never be stale */
export async function readWorksFresh(): Promise<Work[]> {
  return sortWorks(usesBlob ? await readBlob() : await readLocal());
}

export async function writeWorks(works: Work[]) {
  const body = JSON.stringify(works, null, 2);
  if (usesBlob) {
    await put('works.json', body, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
    revalidateTag('works', { expire: 0 });
  } else {
    await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await writeFile(LOCAL_FILE, body);
  }
  revalidatePath('/', 'layout');
}

/** best-effort removal of an uploaded file that no work references any more */
export async function removeFile(url?: string) {
  if (!url) return;
  try {
    if (usesBlob && /\.blob\.vercel-storage\.com\//.test(url)) await del(url);
    else if (url.startsWith('/uploads/')) await unlink(path.join(UPLOAD_DIR, path.basename(url)));
  } catch {}
}
