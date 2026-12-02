import { NextResponse } from 'next/server';
import { checkPassword, makeSession, sessionCookie } from '@/lib/auth';

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (typeof password !== 'string' || !(await checkPassword(password))) {
    await new Promise((r) => setTimeout(r, 500)); // slow down guessing
    return NextResponse.json({ error: 'wrong password' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...sessionCookie, value: await makeSession() });
  return res;
}
