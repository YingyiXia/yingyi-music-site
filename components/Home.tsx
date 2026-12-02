'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { usePlayer } from './PlayerProvider';
import { Shelf } from './Shelf';
import { Panel } from './Panel';
import type { PublicWork } from '@/lib/types';

export function Home({ initialWork }: { initialWork?: PublicWork }) {
  const { intro, risen, register, select, sel } = usePlayer();
  // spines rise once per session, after the start screen (or straight away on a shared link)
  const [rising, setRising] = useState(intro === 'done' && !risen.current);

  useLayoutEffect(() => {
    if (initialWork) {
      register(initialWork);
      if (sel?.id !== initialWork.id) select(initialWork.id, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (risen.current) return;
    const delay = intro === 'go' ? 260 : intro === 'done' ? 0 : -1;
    if (delay < 0) return;
    risen.current = true;
    const a = setTimeout(() => setRising(true), delay);
    const b = setTimeout(() => setRising(false), delay + 900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [intro, risen]);

  return (
    <section className="home">
      <Shelf rising={rising} />
      <Panel />
    </section>
  );
}
