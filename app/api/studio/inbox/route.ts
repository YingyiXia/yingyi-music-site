import { mkdir, readdir, readFile, rename, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { denyUnlessAuthed } from '@/lib/studio/guard';
import { usesBlob } from '@/lib/store';

// Local-only: a folder on this Mac where bounces from Logic are dropped, picked up by the studio.
const DIR = process.env.STUDIO_INBOX_DIR || path.join(os.homedir(), 'Music', 'site-inbox');
const EXT = /\.(wav|mp3|aif|aiff|m4a|flac)$/i;
const safe = (n: unknown): n is string => typeof n === 'string' && n === path.basename(n) && !n.startsWith('.') && EXT.test(n);

export async function GET(req: Request) {
  const denied = await denyUnlessAuthed();
  if (denied) return denied;
  if (usesBlob || process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'not available' }, { status: 404 });
  await mkdir(DIR, { recursive: true });

  const file = new URL(req.url).searchParams.get('file');
  if (file !== null) {
    if (!safe(file)) return NextResponse.json({ error: 'bad name' }, { status: 400 });
    try {
      return new Response(new Uint8Array(await readFile(path.join(DIR, file))), { headers: { 'content-type': 'application/octet-stream' } });
    } catch {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }
  }

  const names = (await readdir(DIR)).filter(safe);
  const files = await Promise.all(names.map(async (name) => {
    const s = await stat(path.join(DIR, name));
    return { name, size: s.size, mtime: s.mtimeMs };
  }));
  files.sort((a, b) => a.mtime - b.mtime);
  return NextResponse.json({ dir: DIR, files });
}

// After a file is imported, move it into done/ so it is not picked up twice.
export async function POST(req: Request) {
  const denied = await denyUnlessAuthed();
  if (denied) return denied;
  if (usesBlob || process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'not available' }, { status: 404 });
  const body = await req.json().catch(() => null);
  if (body?.op !== 'done' || !safe(body.file)) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const done = path.join(DIR, 'done');
  await mkdir(done, { recursive: true });
  const ext = path.extname(body.file);
  const stem = path.basename(body.file, ext);
  await rename(path.join(DIR, body.file), path.join(done, `${stem}-${Date.now()}${ext}`));
  return NextResponse.json({ ok: true });
}
