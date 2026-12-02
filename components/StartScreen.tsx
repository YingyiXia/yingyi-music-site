'use client';

import { useEffect, useRef, useState } from 'react';
import { usePlayer } from './PlayerProvider';

export function StartScreen() {
  const { intro, setIntro } = usePlayer();
  const [coarse, setCoarse] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setCoarse(matchMedia('(pointer: coarse)').matches);
    btn.current?.focus({ preventScroll: true });
  }, []);

  const enter = () => {
    if (intro !== 'show') return;
    setIntro('go');
    setTimeout(() => setIntro('done'), 1000);
  };

  useEffect(() => {
    if (intro !== 'show') return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        enter();
      }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });

  if (intro === 'done') return null;
  return (
    <div className={`intro pad${intro === 'go' ? ' go' : ''}`} onClick={enter}>
      <div className="stage">
        <div className="id"><h2>Yingyi</h2><p className="role">songwriter &amp; producer</p></div>
        <div className="obj" aria-hidden="true">
          <span className="dk"><i /></span>
          <span className="cv">
            <svg viewBox="0 0 100 100">
              <rect width="100" height="100" style={{ fill: 'var(--mb)' }} />
              <circle cx="38" cy="42" r="26" style={{ fill: 'var(--m1)' }} />
              <rect x="56" y="14" width="22" height="22" transform="rotate(12 50 50)" style={{ fill: 'var(--m3)' }} />
              <polygon points="58,78 74,50 90,78" style={{ fill: 'var(--m2)' }} />
            </svg>
          </span>
        </div>
      </div>
      <div className="foot">
        <span className="ledge" aria-hidden="true" />
        <button className="enter" ref={btn}>
          <i><svg width="11" height="11" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2 16 9 4 16z" fill="#E6E1D6" /></svg></i>
          <span>{coarse ? 'tap anywhere to enter' : 'click anywhere to enter'}</span>
        </button>
      </div>
    </div>
  );
}
