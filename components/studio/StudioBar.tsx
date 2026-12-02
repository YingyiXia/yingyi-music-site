'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export function StudioBar() {
  const router = useRouter();
  const path = usePathname();
  if (path === '/studio/login') return null;
  return (
    <div className="bar2 pad">
      <div><Link href="/studio"><b>Studio</b></Link><span>Yingyi</span></div>
      <nav>
        <Link href="/" target="_blank" style={{ color: 'var(--muted)', textDecoration: 'none' }}>view site ↗</Link>
        <button onClick={async () => { await fetch('/api/studio/logout', { method: 'POST' }); router.replace('/studio/login'); router.refresh(); }}>sign out</button>
      </nav>
    </div>
  );
}
