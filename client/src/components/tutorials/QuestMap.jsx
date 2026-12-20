import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DIFFICULTIES, pad } from '../../utils/format';

// Tutorials as a skill tree: three zones (beginner → intermediate → advanced) and a final boss.
// XP comes from finished tutorials. Nothing is locked: the map recommends, it never gates.
const XP = { beginner: 100, intermediate: 250, advanced: 500 };
const PER_LEVEL = 500;

// The final boss, drawn on the pixel grid
const BOSS = ['..XXXXXX..', '.XXXXXXXX.', 'XX..XX..XX', 'XX..XX..XX', 'XXXXXXXXXX', '.XX.XX.XX.', '.XXXXXXXX.', 'X.X.XX.X.X'];

function Node({ t, n, next }) {
  return (
    <Link
      to={`/tutorials/${t.id}`}
      className={`group relative flex items-start gap-3 border p-3 transition-colors duration-fast ease-step ${
        t.isCompleted ? 'border-channel bg-channel/10' : next ? 'border-channel shadow-bloom' : 'border-line-strong bg-surface hover:border-ink'
      }`}
    >
      <span className={`pixel grid h-8 w-8 shrink-0 place-items-center border text-px-sm ${t.isCompleted ? 'border-channel bg-channel text-void' : 'border-line-strong text-ink-faint'}`}>
        {t.isCompleted ? <Check size={16} strokeWidth={3} /> : pad(n)}
      </span>
      <span className="min-w-0">
        <span className="block text-body-sm font-semibold text-ink group-hover:text-channel">{t.title}</span>
        <span className="micro mt-1 block text-ink-faint">
          {t.estimatedMinutes} min · +{XP[t.difficulty] || 100} XP{next ? ' · next up' : ''}
        </span>
      </span>
    </Link>
  );
}

export default function QuestMap({ tutorials }) {
  const { user } = useAuth();
  const done = tutorials.filter((t) => t.isCompleted);
  const xp = done.reduce((sum, t) => sum + (XP[t.difficulty] || 100), 0);
  const level = Math.floor(xp / PER_LEVEL) + 1;
  const into = xp % PER_LEVEL;
  const next = tutorials.find((t) => !t.isCompleted && t.difficulty === 'beginner') || tutorials.find((t) => !t.isCompleted);
  const zones = DIFFICULTIES.map((d) => ({ ...d, items: tutorials.filter((t) => t.difficulty === d.value) }));
  const allBeginner = zones[0].items.length > 0 && zones[0].items.every((t) => t.isCompleted);
  const badges = [
    { name: 'First steps', got: done.length > 0, text: 'Finish any tutorial' },
    { name: 'Journeyman', got: allBeginner, text: 'Finish every beginner tutorial' },
    { name: 'Specialist', got: done.some((t) => t.difficulty === 'advanced'), text: 'Finish an advanced tutorial' }
  ];

  let n = 0;
  return (
    <div className="space-y-8">
      {/* XP bar */}
      <div className="panel p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="micro text-ink-faint">Your level</p>
            <p className="pixel mt-2 text-px-md text-channel">Lvl {pad(level)}</p>
          </div>
          <p className="micro text-ink-faint">{xp} XP · {PER_LEVEL - into} to level {pad(level + 1)}</p>
        </div>
        <div className="mt-4 h-6 border border-line-strong bg-sunken p-[3px]" role="progressbar" aria-valuenow={into} aria-valuemin={0} aria-valuemax={PER_LEVEL} aria-label="Experience toward next level">
          <div className="segments h-full" style={{ width: `${(into / PER_LEVEL) * 100}%` }} />
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b.name} title={b.text} className={`tag ${b.got ? 'border-channel text-channel' : ''}`}>
              <span className={`h-2 w-2 ${b.got ? 'bg-channel' : 'border border-line-strong'}`} aria-hidden="true" />
              {b.name}<span className="sr-only">{b.got ? ' (earned)' : ` (not yet: ${b.text})`}</span>
            </li>
          ))}
        </ul>
        {!user && <p className="mt-4 text-body-sm text-ink-muted"><Link to="/login" className="link">Sign in</Link> and mark tutorials complete to earn XP.</p>}
      </div>

      {/* Zones joined by traces, then the boss */}
      <ol className="grid gap-6 lg:grid-cols-4">
        {zones.map((z) => (
          <li key={z.value} className="relative">
            <p className="label flex items-center gap-2">
              <span className="flex gap-0.5" aria-hidden="true">
                {[1, 2, 3].map((k) => <span key={k} className={`h-2 w-1.5 ${k <= z.level ? 'bg-channel' : 'bg-line-strong'}`} />)}
              </span>
              Zone {z.level} · {z.label}
            </p>
            <ol className="relative space-y-3 border-l-2 border-line-strong pl-4">
              {z.items.length === 0 && <li className="log text-ink-faint">No quests yet</li>}
              {z.items.map((t) => {
                n += 1;
                return <li key={t.id}><Node t={t} n={n} next={next?.id === t.id} /></li>;
              })}
            </ol>
          </li>
        ))}
        <li>
          <p className="label">Final boss</p>
          <Link to={user ? '/tutorials/new' : '/register'} className="group flex flex-col items-center gap-4 border-2 border-dashed border-channel p-6 text-center hover:bg-channel/10">
            <svg viewBox="0 0 10 8" width="80" height="64" shapeRendering="crispEdges" aria-hidden="true">
              {BOSS.flatMap((row, y) => [...row].map((c, x) => c === 'X' && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className="fill-channel" />))}
            </svg>
            <span className="pixel text-px-sm text-ink">Write your own module</span>
            <span className="text-[12px] leading-4 text-ink-muted">Build a module on top of EngineCore, then teach it: write a tutorial about it.</span>
          </Link>
        </li>
      </ol>
    </div>
  );
}
