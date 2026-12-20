import { useEffect, useMemo, useState } from 'react';
import { LEFT, RIGHT, HANDS } from '../layout/SoulMark';
import { useAchievements } from '../../context/AchievementsContext';

// First-visit boot screen: a BIOS-style log with real (local, never sent anywhere) browser info,
// a clearly labelled simulated memory test, then the logo assembling from falling pixels.
// About 1.8 s, skippable with any key, click, touch or scroll. The real page renders underneath.
const KEY = 'soulmate.booted';

export const shouldBoot = () => {
  try {
    return !localStorage.getItem(KEY);
  } catch {
    return false;
  }
};

function browserName() {
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'Edge';
  if (/OPR\//.test(ua)) return 'Opera';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Chrome\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Unknown browser';
}

export default function Boot({ onDone }) {
  const { unlock } = useAchievements();
  const [shown, setShown] = useState(0);
  const [mem, setMem] = useState(0);
  const [logo, setLogo] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const info = useMemo(() => {
    const memGb = navigator.deviceMemory || 8;
    return {
      memMb: memGb * 1024,
      lines: [
        ['CPU', `${navigator.hardwareConcurrency || '?'} logical cores`],
        ['Display', `${window.screen.width}×${window.screen.height} @ ${window.devicePixelRatio || 1}x`],
        ['Browser', `${browserName()} · ${navigator.userAgentData?.platform || navigator.platform || 'unknown OS'} · ${navigator.language}`]
      ],
      modules: ['EngineCore', 'WindowManager', 'Renderer', 'Input', 'Scenes']
    };
  }, []);

  const total = info.lines.length + 1 + info.modules.length;

  const finish = (skipped) => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    if (!skipped) unlock('boot');
    setLeaving(true);
    setTimeout(onDone, skipped ? 0 : 200);
  };

  useEffect(() => {
    const timers = [];
    for (let i = 1; i <= total; i++) timers.push(setTimeout(() => setShown(i), i * 90));
    const memStart = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - memStart) / 500);
      setMem(Math.round(p * info.memMb));
      if (p < 1) timers.push(setTimeout(tick, 40));
    };
    timers.push(setTimeout(tick, 4 * 90));
    timers.push(setTimeout(() => setLogo(true), total * 90 + 60));
    timers.push(setTimeout(() => finish(false), total * 90 + 60 + 650));
    const skip = () => finish(true);
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('wheel', skip, { once: true, passive: true });
    window.addEventListener('touchstart', skip, { once: true, passive: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchstart', skip);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pixels = [...LEFT.map((p) => [...p, 'fill-ink']), [...HANDS[0], 'fill-ink'], ...RIGHT.map((p) => [...p, 'fill-signal']), [...HANDS[1], 'fill-signal']];

  const row = (i, label, value, status) =>
    shown > i && (
      <li key={label} className="flex gap-2">
        <span>{label}</span>
        <span className="flex-1 border-b border-dotted border-line-strong" />
        <span className={status ? 'text-signal' : 'text-ink'}>{value}</span>
      </li>
    );

  return (
    <div aria-hidden="true" className={`fixed inset-0 z-[300] flex items-center justify-center bg-void px-6 transition-opacity duration-base ${leaving ? 'opacity-0' : 'opacity-100'}`}>
      <div className="w-full max-w-xl">
        <p className="micro text-ink-faint">Soul-Mate BIOS · v0.6 · senior project</p>
        <ol className="log mt-6 space-y-1 text-ink-muted">
          {info.lines.map(([k, v], i) => row(i, k, v))}
          {shown > info.lines.length && (
            <li className="flex gap-2">
              <span>Memory test</span>
              <span className="flex-1 border-b border-dotted border-line-strong" />
              <span className="tabular-nums text-ink">{mem} MB {mem >= info.memMb ? 'OK' : ''}</span>
              <span className="text-ink-faint">(simulated)</span>
            </li>
          )}
          {info.modules.map((m, i) => shown > info.lines.length + 1 + i && (
            <li key={m} className="flex gap-3"><span className="text-signal">[ OK ]</span><span className="text-ink">{m}</span></li>
          ))}
        </ol>
        <div className="mt-8 flex items-center gap-4">
          <svg viewBox="0 0 16 16" width="64" height="64" shapeRendering="crispEdges" className="overflow-visible">
            {pixels.map(([x, y, cls], i) => (
              <rect key={i} x={x} y={y} width="1" height="1" className={`boot-pixel ${cls}`}
                style={{ transform: logo ? 'translateY(0)' : `translateY(${-8 - ((x * 7 + y * 3) % 9)}px)`, opacity: logo ? 1 : 0, transitionDelay: `${((x * 5 + y * 11) % 13) * 18}ms` }} />
            ))}
          </svg>
          <span className={`pixel text-px-md font-bold text-ink transition-opacity duration-base ${logo ? 'opacity-100' : 'opacity-0'}`}>Soul-Mate</span>
        </div>
        <p className="micro mt-8 text-ink-faint">Press any key to skip</p>
      </div>
    </div>
  );
}
