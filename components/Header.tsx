'use client';

import { TLink as Link } from './TLink';
import { usePathname } from 'next/navigation';
import { usePlayer, type Filter } from './PlayerProvider';

const FD: [Filter, string, number][] = [['all', 'all', 0], ['song', 'songs', 12], ['demo', 'demos', 9], ['motif', 'motifs', 6]];

export function Header() {
  const { filter, setFilter, queue, toggleHooks } = usePlayer();
  const path = usePathname();
  const onAbout = path.startsWith('/about');
  return (
    <header className="pad">
      <Link className="name" href={onAbout ? '/' : '/about'}><b>Yingyi</b><span>songwriter &amp; producer</span></Link>
      {!onAbout && <div className="filters fi" role="group" aria-label="Filter by type">
        {FD.map(([f, label, s]) => (
          <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {s ? <i style={{ width: s, height: s }} /> : null}
            {label}
          </button>
        ))}
      </div>}
      <div className="right">
        {(!onAbout || queue) && (
          <button className="hooks fi" aria-pressed={!!queue} onClick={toggleHooks}>
            <svg width="10" height="10" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 1 17 9 3 17z" fill="currentColor" /></svg>
            <span>{queue ? 'stop' : 'play hooks'}</span>
          </button>
        )}
        <nav aria-label="Main">
          {onAbout
            ? <Link className="back" href="/">← works</Link>
            : <Link href="/about">about &amp; contact</Link>}
        </nav>
      </div>
    </header>
  );
}
