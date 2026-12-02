'use client';
import { usePathname } from 'next/navigation';

export function Main({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return <main className="view pad" key={path.startsWith('/about') ? 'about' : 'home'}>{children}</main>;
}
