import { Link } from 'react-router-dom';

const COLS = [
  { title: 'Explore', links: [['/games', 'Games'], ['/tutorials', 'Tutorials'], ['/changelog', 'Changelog']] },
  { title: 'Project', links: [['/analytics', 'Analytics'], ['/register', 'Create an account']] }
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line-strong">
      <div className="mx-auto grid max-w-container gap-8 px-4 py-12 sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div>
          <p className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-channel" aria-hidden="true" />
            <span className="pixel text-px-sm font-bold">Soul-Mate</span>
          </p>
          <p className="mt-4 max-w-sm text-body-sm text-ink-muted">
            A code-first, modular game engine for .NET. Senior project by Volkan Zeki, Deniz Kılıçoğlu, Berk Sönmezateş,
            Arda Orçun Gönüldinç and Alara Başak Kılıçarslan.
          </p>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="label text-ink-faint">{c.title}</p>
            <ul className="space-y-2">
              {c.links.map(([to, label]) => (
                <li key={to}><Link to={to} className="text-body-sm text-ink-muted hover:text-ink">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line-strong">
        <div className="micro mx-auto flex max-w-container flex-wrap justify-between gap-2 px-4 py-4 text-ink-faint sm:px-6">
          <span>Soul-Mate · .NET game engine · Senior project</span>
          <span>Do not turn off your console</span>
        </div>
      </div>
    </footer>
  );
}
