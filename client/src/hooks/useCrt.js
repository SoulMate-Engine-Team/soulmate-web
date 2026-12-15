import { useCallback, useEffect, useState } from 'react';

// CRT FX (scanlines, grain, colour split, glitch). Defaults to off when the OS asks for reduced motion.
const KEY = 'soulmate.crt';

export function readCrt() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved === 'on';
  } catch {
    /* storage unavailable */
  }
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function applyCrt(on) {
  document.documentElement.classList.toggle('crt-off', !on);
}

export function useCrt() {
  const [on, setOn] = useState(readCrt);
  useEffect(() => applyCrt(on), [on]);
  const toggle = useCallback(() => {
    setOn((v) => {
      try {
        localStorage.setItem(KEY, v ? 'off' : 'on');
      } catch {
        /* keep for this tab only */
      }
      return !v;
    });
  }, []);
  return [on, toggle];
}
