import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { useAchievements } from '../../context/AchievementsContext';
import { shouldBoot } from './Boot';

// Every extra is lazy-loaded, so none of them slows down the first page load.
const Boot = lazy(() => import('./Boot'));
const CursorFX = lazy(() => import('./CursorFX'));
const Mascot = lazy(() => import('./Mascot'));
const CommandPalette = lazy(() => import('./CommandPalette'));
const BuildLog = lazy(() => import('./BuildLog'));

const isTyping = (el) => el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.tagName === 'CANVAS');

export default function Extras() {
  const s = useSettings();
  const { unlock, track, rewardUnlocked } = useAchievements();
  const { pathname } = useLocation();
  const [boot, setBoot] = useState(() => shouldBoot() && !s.calm);
  const [palette, setPalette] = useState(false);
  const [build, setBuild] = useState(false);
  const typed = useRef('');

  // Keyboard: Ctrl/Cmd+K for the palette; typing "dotnet build" outside any field opens the build log
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || e.key.length !== 1) return;
      typed.current = (typed.current + e.key.toLowerCase()).slice(-12);
      if (typed.current === 'dotnet build') {
        typed.current = '';
        setBuild(true);
      }
    };
    const openPalette = () => setPalette(true);
    const openBuild = () => setBuild(true);
    window.addEventListener('keydown', key);
    window.addEventListener('soulmate:palette', openPalette);
    window.addEventListener('soulmate:build', openBuild);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('soulmate:palette', openPalette);
      window.removeEventListener('soulmate:build', openBuild);
    };
  }, []);

  useEffect(() => {
    if (build) unlock('build');
  }, [build, unlock]);

  // Achievements that come from visiting pages
  useEffect(() => {
    const game = pathname.match(/^\/games\/(\d+)$/);
    const tut = pathname.match(/^\/tutorials\/(\d+)$/);
    if (game) track('games', game[1]);
    if (tut) track('tutorials', tut[1]);
  }, [pathname, track]);

  // Music: starts only after the user turns sound on (a click), layers follow the dungeon's modules
  useEffect(() => {
    let cancelled = false;
    import('../../fx/chiptune').then((m) => {
      if (cancelled) return;
      if (s.sound) {
        m.start(s.modules);
        if (m.setLayers(s.modules) >= 4) unlock('composer');
      } else m.stop();
    });
    return () => {
      cancelled = true;
    };
  }, [s.sound, s.modules, unlock]);

  const fx = !s.calm && ((s.trail && rewardUnlocked('trail')) || (s.burst && rewardUnlocked('burst')));

  return (
    <Suspense fallback={null}>
      {boot && <Boot onDone={() => setBoot(false)} />}
      {s.mascot && <Mascot calm={s.calm} />}
      {fx && <CursorFX trail={s.trail && rewardUnlocked('trail')} burst={s.burst && rewardUnlocked('burst')} />}
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
      {build && <BuildLog onClose={() => setBuild(false)} calm={s.calm} sound={s.sound} />}
    </Suspense>
  );
}
