import { NextResponse } from 'next/server';
import { denyUnlessAuthed } from '@/lib/studio/guard';
import { usesBlob } from '@/lib/store';

export async function GET() {
  return (await denyUnlessAuthed()) ?? NextResponse.json({ mode: usesBlob ? 'blob' : 'local' });
}
