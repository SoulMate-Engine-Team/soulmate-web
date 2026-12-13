import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-md" aria-label="Soul-Mate home">
      <img src="/favicon.svg" alt="" className="h-7 w-7" />
      <span className="font-display text-lg font-extrabold tracking-tight text-paper">
        Soul-Mate
      </span>
    </Link>
  );
}
