import { Link } from 'react-router-dom';
import SoulMark from './SoulMark';

// Mark + wordmark. The right soul follows the section's channel colour.
export default function Logo() {
  return (
    <Link to="/" className="group inline-flex shrink-0 items-center gap-2" aria-label="Soul-Mate home">
      <SoulMark size={32} />
      <span className="pixel text-px-sm font-bold text-ink">Soul-Mate</span>
    </Link>
  );
}
