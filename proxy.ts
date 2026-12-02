import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, verifySession } from '@/lib/auth';

// Guards /studio/* and the write API. Route handlers re-check as well.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/studio/login' || pathname === '/api/studio/login') return NextResponse.next();
  if (await verifySession(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/studio/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/studio/:path*', '/api/studio/:path*'] };
