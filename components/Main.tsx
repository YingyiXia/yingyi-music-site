'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const section = (p: string) => (p.startsWith('/about') ? 'about' : 'home');
const OUT_MS = 320; // matches the fade token in the spec

const Ctx = createContext<{ leaving: boolean; go: (href: string) => void }>({ leaving: false, go: () => {} });
export const useTransition = () => useContext(Ctx);

/** Page changes between / and /about fade the old page out, then the new one in. */
export function Transition({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { setLeaving(false); }, [path]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = useCallback((href: string) => {
    if (section(href) === section(path) || matchMedia('(prefers-reduced-motion: reduce)').matches) { router.push(href); return; }
    setLeaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => router.push(href), OUT_MS);
  }, [path, router]);

  return <Ctx.Provider value={{ leaving, go }}>{children}</Ctx.Provider>;
}

export function Main({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { leaving } = useTransition();
  return <main className={`view pad${leaving ? ' out' : ''}`} key={section(path)}>{children}</main>;
}
