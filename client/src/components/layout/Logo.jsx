import { Link } from 'react-router-dom';

// Wordmark: pixel type + a 10px channel square
export default function Logo() {
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-2" aria-label="Soul-Mate home">
      <span className="h-2.5 w-2.5 bg-channel" aria-hidden="true" />
      <span className="pixel text-px-sm font-bold text-ink">Soul-Mate</span>
    </Link>
  );
}
