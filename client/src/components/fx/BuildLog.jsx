import { useEffect, useRef, useState } from 'react';
import { jingle } from '../../fx/chiptune';

// Easter egg: a fake `dotnet build` log in a terminal dialog, with a success jingle when sound is on
const LINES = [
  ['$ dotnet build', 'text-ink'],
  ['MSBuild version 17 for .NET', ''],
  ['  Determining projects to restore...', ''],
  ['  All projects are up-to-date for restore.', ''],
  ['  SoulMate -> bin/Debug/net8.0/SoulMate.dll', ''],
  ['  SoulMate.Web -> bin/Debug/net8.0/SoulMate.Web.dll', ''],
  ['', ''],
  ['Build succeeded.', 'text-channel'],
  ['    0 Warning(s)', ''],
  ['    0 Error(s)', ''],
  ['', ''],
  [`Time Elapsed 00:00:0${2 + Math.floor(Math.random() * 6)}.${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`, '']
];

export default function BuildLog({ onClose, calm, sound }) {
  const [n, setN] = useState(calm ? LINES.length : 1);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    if (calm) {
      if (sound) jingle();
      return undefined;
    }
    const timers = LINES.map((_, i) => setTimeout(() => setN(i + 1), i * 110));
    timers.push(setTimeout(() => sound && jingle(), LINES.length * 110));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[250] grid place-items-center bg-[rgba(7,7,8,0.84)] px-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="dotnet build output" className="panel w-full max-w-xl bg-sunken" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <span className="label mb-0">Terminal</span>
          <button ref={closeRef} onClick={onClose} className="btn-ghost btn-sm">Close · Esc</button>
        </div>
        <pre className="min-h-[300px] overflow-x-auto p-5 font-mono text-[13px] leading-5 text-ink-muted" aria-live="polite">
          {LINES.slice(0, n).map(([t, c], i) => <div key={i} className={c}>{t || ' '}</div>)}
          {n < LINES.length && <span className="cursor" />}
        </pre>
      </div>
    </div>
  );
}
