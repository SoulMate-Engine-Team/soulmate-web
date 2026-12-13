import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-ink-700/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-paper-muted sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div>
          <p className="font-display text-base font-bold text-paper">Soul-Mate</p>
          <p className="mt-2 max-w-sm">
            A code-first, modular game engine for .NET. Senior project by Volkan Zeki, Deniz Kılıçoğlu, Berk Sönmezateş,
            Arda Orçun Gönüldinç and Alara Başak Kılıçarslan.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link to="/games" className="hover:text-paper">Games</Link>
          <Link to="/tutorials" className="hover:text-paper">Tutorials</Link>
          <Link to="/changelog" className="hover:text-paper">Changelog</Link>
        </div>
        <div className="flex flex-col gap-2">
          <Link to="/analytics" className="hover:text-paper">Analytics</Link>
          <Link to="/register" className="hover:text-paper">Create an account</Link>
        </div>
      </div>
    </footer>
  );
}
