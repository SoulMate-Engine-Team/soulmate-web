import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

// The two souls from the logo, living in the bottom-left corner.
// They look toward the pointer, nap after 30 s without input, hop when a module snaps in,
// and give one short tip per page. Decorative: hidden from screen readers and on small screens.
// Calm mode keeps them still. They can be switched off in Achievements & settings.
const BODY = ['.XXXX.', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'X.XX.X'];

const TIPS = [
  [/^\/$/, 'Psst. Press Ctrl+K to open the command palette. It understands "look" and "go".'],
  [/^\/games$/, 'Pick modules on the left to see which games use them.'],
  [/^\/games\/\d+$/, 'Rate the game below once you have played it.'],
  [/^\/tutorials$/, 'Try the quest map view. Finished tutorials earn XP.'],
  [/^\/tutorials\/\d+$/, 'Every "##" heading is one step. We are rooting for you.'],
  [/^\/achievements$/, 'Unlock three achievements to earn a pixel trail.']
];

function Soul({ x0, color, eye, asleep }) {
  const cells = [];
  BODY.forEach((r, y) => [...r].forEach((c, x) => c === 'X' && cells.push([x0 + x, 4 + y])));
  const eyes = asleep ? [] : [[x0 + 1 + eye.dx, 6 + eye.dy], [x0 + 4 + eye.dx, 6 + eye.dy]].map(([x, y]) => [Math.min(Math.max(x, x0 + 1), x0 + 4), y]);
  return (
    <g>
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={color} />)}
      {eyes.map(([x, y], i) => <rect key={`e${i}`} x={x} y={y} width="1" height="1" className="fill-void" />)}
      {asleep && <rect x={x0 + 1} y={6} width="4" height="1" className="fill-void" opacity="0.5" />}
    </g>
  );
}

export default function Mascot({ calm }) {
  const ref = useRef(null);
  const [eye, setEye] = useState({ dx: 0, dy: 0 });
  const [asleep, setAsleep] = useState(false);
  const [hop, setHop] = useState(0);
  const [tip, setTip] = useState(null);
  const { pathname } = useLocation();

  // Eyes follow the pointer (throttled to animation frames)
  useEffect(() => {
    let idle;
    let raf = 0;
    const wakeUp = () => {
      setAsleep(false);
      clearTimeout(idle);
      idle = setTimeout(() => setAsleep(true), 30000);
    };
    const move = (e) => {
      wakeUp();
      if (calm || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        setEye({ dx: Math.abs(dx) < 80 ? 0 : dx > 0 ? 1 : -1, dy: dy < -120 ? -1 : 0 });
      });
    };
    const link = () => setHop((h) => h + 1);
    wakeUp();
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('keydown', wakeUp);
    window.addEventListener('scroll', wakeUp, { passive: true });
    window.addEventListener('soulmate:link', link);
    return () => {
      clearTimeout(idle);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('keydown', wakeUp);
      window.removeEventListener('scroll', wakeUp);
      window.removeEventListener('soulmate:link', link);
    };
  }, [calm]);

  // One tip per page per session, after a short pause; it hides itself after 9 s
  useEffect(() => {
    setTip(null);
    const match = TIPS.find(([re]) => re.test(pathname));
    if (!match) return undefined;
    const key = `soulmate.tip.${match[0].source}`;
    try {
      if (sessionStorage.getItem(key)) return undefined;
    } catch {
      /* ignore */
    }
    const show = setTimeout(() => {
      setTip(match[1]);
      try {
        sessionStorage.setItem(key, '1');
      } catch {
        /* ignore */
      }
    }, 2500);
    const hide = setTimeout(() => setTip(null), 11500);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [pathname]);

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-[150] hidden items-end gap-3 sm:flex">
      <div ref={ref} aria-hidden="true" key={hop} className={calm ? '' : hop ? 'mascot-hop' : 'mascot-bob'}>
        <svg viewBox="0 0 16 16" width="48" height="48" shapeRendering="crispEdges" className="overflow-visible">
          <Soul x0={1} color="fill-ink" eye={eye} asleep={asleep} />
          <Soul x0={9} color="fill-channel" eye={eye} asleep={asleep} />
          <rect x="7" y="9" width="1" height="1" className="fill-ink" />
          <rect x="8" y="9" width="1" height="1" className="fill-channel" />
          {asleep && (
            <g className="fill-ink-faint">
              <rect x="13" y="0" width="2" height="1" /><rect x="14" y="1" width="1" height="1" /><rect x="13" y="2" width="2" height="1" />
            </g>
          )}
        </svg>
      </div>
      {tip && (
        <div className="pointer-events-auto relative mb-8 max-w-[260px] border border-line-strong bg-surface px-3 py-2 pr-8 text-[12px] leading-4 text-ink-muted" role="status">
          {tip}
          <button onClick={() => setTip(null)} className="absolute right-1 top-1 grid h-6 w-6 place-items-center text-ink-faint hover:text-ink" aria-label="Dismiss tip">×</button>
        </div>
      )}
    </div>
  );
}
