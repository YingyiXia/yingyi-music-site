'use client';

import { TLink as Link } from './TLink';
import { usePathname } from 'next/navigation';
import { usePlayer, type Filter } from './PlayerProvider';

const FD: [Filter, string, number][] = [['all', 'all', 0], ['song', 'songs', 12], ['demo', 'demos', 9], ['motif', 'motifs', 6]];

export function Header() {
  const { filter, setFilter, queue, toggleHooks } = usePlayer();
  const path = usePathname();
  return (
    <header className="pad">
      <Link className="name" href="/about"><b>Yingyi</b><span>songwriter &amp; producer</span></Link>
      <div className="filters" role="group" aria-label="Filter by type">
        {FD.map(([f, label, s]) => (
          <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {s ? <i style={{ width: s, height: s }} /> : null}
            {label}
          </button>
        ))}
      </div>
      <div className="right">
        <button className="hooks" aria-pressed={!!queue} onClick={toggleHooks}>
          <svg width="10" height="10" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 1 17 9 3 17z" fill="currentColor" /></svg>
          <span>{queue ? 'stop' : 'play hooks'}</span>
        </button>
        <nav aria-label="Main"><Link href="/about" aria-current={path === '/about' ? 'page' : undefined}>about &amp; contact</Link></nav>
      </div>
    </header>
  );
}
