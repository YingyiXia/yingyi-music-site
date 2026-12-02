import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { denyUnlessAuthed } from '@/lib/studio/guard';
import { UPLOAD_DIR, usesBlob } from '@/lib/store';

const TYPES: Record<string, string> = { 'audio/mpeg': '.mp3', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Dev-only stand-in for Blob so the studio works without a token. Never active in production.
export async function POST(req: Request) {
  const denied = await denyUnlessAuthed();
  if (denied) return denied;
  if (usesBlob || process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'not available' }, { status: 404 });
  const ext = TYPES[req.headers.get('content-type') ?? ''];
  if (!ext) return NextResponse.json({ error: 'unsupported type' }, { status: 415 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > 40 * 1024 * 1024) return NextResponse.json({ error: 'too large' }, { status: 413 });
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = nanoid(12) + ext;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return NextResponse.json({ url: `/uploads/${name}` });
}
