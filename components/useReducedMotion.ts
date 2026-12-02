'use client';
import { useEffect, useState } from 'react';

export function useReducedMotion() {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)');
    setRm(m.matches);
    const on = () => setRm(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return rm;
}
