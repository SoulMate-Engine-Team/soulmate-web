import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

// Site-wide preferences, kept in this browser only.
// - crt: scanlines, grain and edge colour split (CRT power button)
// - calm: no motion (boot, glitch, typewriter, cursor effects, mascot animation). Defaults to on
//   when the OS asks for reduced motion.
// - sound: music and jingles. Never saved, so the site never starts with sound on (no autoplay).
// - trail / burst: cursor rewards from achievements (opt-in)
// - mascot: show the two souls in the corner
// - modules: engine modules added in the architecture dungeon (drives the music layers)
const KEY = 'soulmate.settings';
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const DEFAULTS = () => ({ crt: !reducedMotion(), calm: reducedMotion(), trail: false, burst: false, mascot: true, modules: [] });

export function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    // Older builds saved only the CRT flag under soulmate.crt
    const legacy = localStorage.getItem('soulmate.crt');
    const base = DEFAULTS();
    if (legacy && !saved) base.crt = legacy === 'on';
    return { ...base, ...(saved || {}), sound: false };
  } catch {
    return { ...DEFAULTS(), sound: false };
  }
}

export function applySettings(s) {
  const root = document.documentElement;
  root.classList.toggle('crt-off', !s.crt);
  root.classList.toggle('calm', s.calm);
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(readSettings);

  useEffect(() => {
    applySettings(settings);
    const { sound, ...persist } = settings;
    try {
      localStorage.setItem(KEY, JSON.stringify(persist));
    } catch {
      /* storage unavailable: settings last for this tab only */
    }
  }, [settings]);

  const set = useCallback((patch) => setSettings((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) })), []);
  const toggle = useCallback((key) => setSettings((s) => ({ ...s, [key]: !s[key] })), []);
  const value = useMemo(() => ({ ...settings, set, toggle }), [settings, set, toggle]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
