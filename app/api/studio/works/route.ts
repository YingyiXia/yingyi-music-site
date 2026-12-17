import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { denyUnlessAuthed } from '@/lib/studio/guard';
import { readWorksFresh, removeFile, writeWorks, usesBlob } from '@/lib/store';
import { Invalid, parseWorkInput, uniqueSlug } from '@/lib/studio/validate';
import type { Work } from '@/lib/types';
import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function GET() {
  return (await denyUnlessAuthed()) ?? NextResponse.json(await readWorksFresh());
}

// One writer, a few dozen works: read-modify-write of works.json is enough.
export async function POST(req: Request) {
  const denied = await denyUnlessAuthed();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const works = await readWorksFresh();

  try {
    if (body?.op === 'upsert') {
      const input = parseWorkInput(body.work);
      const existing = typeof body.work?.id === 'string' ? works.find((w) => w.id === body.work.id) : undefined;
      let saved: Work;
      if (existing) {
        if (!usesBlob && existing.audioUrl !== input.audioUrl) {
          const folder = path.join(os.homedir(),'Music/site-inbox/.history');
          await mkdir(folder,{recursive:true});
          const {id,audioUrl,peaks,durationSec,bpm,key,mood,hook} = existing;
          await writeFile(path.join(folder,id+'-'+Date.now()+'.json'),JSON.stringify({audioUrl,peaks,durationSec,bpm,key,mood,hook}));
        }
        // slug stays put so links already sent keep working
        saved = { ...existing, ...input, mood: Object.keys(input.mood).length ? input.mood : existing.mood };
        if (usesBlob && existing.audioUrl !== saved.audioUrl) await removeFile(existing.audioUrl);
        if (existing.coverImageUrl && existing.coverImageUrl !== saved.coverImageUrl) await removeFile(existing.coverImageUrl);
        works[works.indexOf(existing)] = saved;
      } else {
        saved = {
          ...input,
          id: nanoid(10),
          slug: uniqueSlug(input.title, works.map((w) => w.slug)),
          order: works.reduce((m, w) => Math.max(m, w.order), -1) + 1,
          createdAt: new Date().toISOString(),
        };
        works.push(saved);
      }
      await writeWorks(works);
      return NextResponse.json({ work: saved });
    }

    if (body?.op === 'delete' && typeof body.id === 'string') {
      const w = works.find((x) => x.id === body.id);
      if (!w) return NextResponse.json({ error: 'not found' }, { status: 404 });
      await writeWorks(works.filter((x) => x.id !== w.id));
      await removeFile(w.audioUrl);
      await removeFile(w.coverImageUrl);
      return NextResponse.json({ ok: true });
    }

    if (body?.op === 'reorder' && Array.isArray(body.ids) && body.ids.every((i: unknown) => typeof i === 'string')) {
      const rank = new Map<string, number>(body.ids.map((id: string, i: number) => [id, i]));
      works.forEach((w) => (w.order = rank.get(w.id) ?? body.ids.length + w.order));
      works.sort((a, b) => a.order - b.order).forEach((w, i) => (w.order = i));
      await writeWorks(works);
      return NextResponse.json({ ok: true });
    }
  } catch (e) {
    if (e instanceof Invalid) return NextResponse.json({ error: `invalid: ${e.message}` }, { status: 400 });
    throw e;
  }
  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}
