import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, verifySession } from '@/lib/auth';

/** returns a 401 response when the caller is not signed in, otherwise null */
export async function denyUnlessAuthed() {
  const ok = await verifySession((await cookies()).get(COOKIE)?.value);
  return ok ? null : NextResponse.json({ error: 'unauthorized' }, { status: 401 });
}
