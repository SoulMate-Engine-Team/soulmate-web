import PageHeader from '../components/layout/PageHeader';
import SectionHead from '../components/layout/SectionHead';
import Switch from '../components/ui/Switch';
import ConfirmButton from '../components/ui/ConfirmButton';
import { ACHIEVEMENTS, REWARDS, useAchievements } from '../context/AchievementsContext';
import { useSettings } from '../context/SettingsContext';
import { formatDate, pad } from '../utils/format';

// Achievements, their cosmetic rewards and every site setting in one place.
// All of it is stored in this browser only.
export default function AchievementsPage() {
  const { unlocked, seen, count, total, rewardUnlocked, reset } = useAchievements();
  const s = useSettings();

  const settings = [
    ['crt', 'CRT effects', 'Scanlines, grain and a slight colour split at the screen edges.'],
    ['calm', 'Calm mode', 'Turns off all motion: boot screen, glitches, typing effects, cursor effects and mascot animation.'],
    ['sound', 'Sound', 'Chiptune music and jingles. Always starts muted.'],
    ['mascot', 'The souls', 'The two little souls in the bottom-left corner.']
  ];

  return (
    <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
      <PageHeader eyebrow="Account · this browser" title="achievements & settings"
        actions={<span className="pixel text-px-md text-channel">{pad(count)}/{pad(total)}</span>}>
        Achievements unlock cosmetic rewards. Nothing on the site needs them, and they are stored only in this browser.
      </PageHeader>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((a, i) => {
          const at = unlocked[a.id];
          const progress = a.goal ? Math.min((seen[a.id] || []).length, a.goal) : null;
          return (
            <li key={a.id} className={`flex gap-4 border p-4 ${at ? 'border-channel bg-channel/10' : 'border-line-strong bg-surface'}`}>
              <span className={`pixel grid h-10 w-10 shrink-0 place-items-center border text-px-sm ${at ? 'border-channel bg-channel text-void' : 'border-line-strong text-ink-faint'}`}>{pad(i + 1)}</span>
              <div className="min-w-0">
                <p className={`text-body-sm font-semibold ${at ? 'text-ink' : 'text-ink-muted'}`}>{a.title}</p>
                <p className="mt-1 text-[12px] leading-4 text-ink-faint">{a.text}</p>
                <p className="micro mt-2 text-ink-faint">
                  {at ? `Unlocked ${formatDate(at)}` : progress !== null ? `${progress}/${a.goal}` : 'Locked'}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="mt-16" aria-labelledby="rewards">
        <SectionHead id="rewards" title="rewards" note="Turn on what you have unlocked. Cursor effects stay off in calm mode." />
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {REWARDS.map((r) => {
            const ok = rewardUnlocked(r.key);
            return (
              <li key={r.key} className="panel flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-body-sm font-semibold text-ink">{r.title}</p>
                  <p className="mt-1 text-[12px] leading-4 text-ink-faint">{ok ? r.text : `Unlocks at ${r.at} achievements.`}</p>
                </div>
                {ok ? <Switch label={r.title} hideLabel checked={s[r.key]} onChange={() => s.toggle(r.key)} /> : <span className="micro text-ink-faint">{pad(count)}/{pad(r.at)}</span>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="settings">
        <SectionHead id="settings" title="settings" />
        <ul className="mt-8 divide-y divide-line border border-line-strong">
          {settings.map(([key, title, text]) => (
            <li key={key} className="flex items-center justify-between gap-6 px-5 py-4">
              <div>
                <p className="text-body-sm font-semibold text-ink">{title}</p>
                <p className="mt-1 text-[12px] leading-4 text-ink-faint">{text}</p>
              </div>
              <Switch label={title} hideLabel checked={s[key]} onChange={() => s.toggle(key)} />
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <ConfirmButton className="btn-danger btn-sm" confirmLabel="Click again to reset" onConfirm={reset}>Reset achievements</ConfirmButton>
          <button className="btn-ghost btn-sm" onClick={() => { try { localStorage.removeItem('soulmate.booted'); } catch { /* ignore */ } window.location.reload(); }}>Replay boot screen</button>
        </div>
      </section>
    </div>
  );
}
