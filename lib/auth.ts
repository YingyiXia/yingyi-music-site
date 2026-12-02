// Web Crypto only, so it works in the proxy and in route handlers.
export const COOKIE = 'studio_session';
const MAX_AGE = 60 * 60 * 24 * 30;
const enc = new TextEncoder();

function secret() {
  return process.env.STUDIO_SECRET || process.env.STUDIO_PASSWORD || '';
}

async function hmac(msg: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function checkPassword(input: string) {
  const pw = process.env.STUDIO_PASSWORD;
  if (!pw) return false; // fail closed: no password configured, no studio
  return same(await hmac('pw:' + input), await hmac('pw:' + pw));
}

export async function makeSession() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  return `${exp}.${await hmac('session:' + exp)}`;
}

export async function verifySession(token: string | undefined) {
  if (!token || !secret()) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return same(sig, await hmac('session:' + exp));
}

export const sessionCookie = { name: COOKIE, maxAge: MAX_AGE, path: '/', httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' };
