import { Link } from 'react-router-dom';
import GameCover from './GameCover';
import StarRating from '../ui/StarRating';
import { StatusBadge } from '../ui/Badges';
import { formatNumber, pad } from '../../utils/format';

// Cartridge label: metadata row, screen, title, tagline, then rating / downloads / author on a dashed rule.
// The card always uses the games channel, whatever page it sits on.
export default function GameCard({ game, showStatus = false }) {
  return (
    <Link
      to={`/games/${game.id}`}
      data-channel="games"
      className="group relative flex flex-col gap-3 border border-line-strong bg-surface p-4 transition-colors duration-fast ease-step hover:border-channel hover:shadow-bloom focus-visible:border-channel focus-visible:shadow-bloom"
    >
      <span className="absolute -left-px -top-px h-1 w-8 bg-channel" aria-hidden="true" />
      <div className="micro flex items-center justify-between gap-3 text-ink-faint">
        <span>Cart-{pad(game.id ?? 0, 3)}{game.version ? ` · v${game.version}` : ''}</span>
        {showStatus ? <StatusBadge status={game.status} /> : game.isOfficial ? <span className="tag-channel">Official</span> : <span>Community</span>}
      </div>
      <GameCover game={game} className="border border-line-strong group-hover:border-channel" />
      <h3 className="glitch text-title font-bold">{game.title}</h3>
      <p className="line-clamp-2 text-body-sm text-ink-muted">{game.tagline}</p>
      <div className="mt-auto flex items-center gap-4 border-t border-dashed border-line-strong pt-3">
        <span className="inline-flex items-center gap-2">
          <StarRating value={game.rating || 0} size={12} />
          <span className="micro text-ink-muted">{game.reviewCount ? game.rating.toFixed(1) : 'No reviews'}</span>
        </span>
        <span className="micro text-ink-faint">
          DL <span className="font-pixel text-px-sm text-ink">{formatNumber(game.downloadCount)}</span>
        </span>
        <span className="micro ml-auto truncate normal-case tracking-normal text-ink-faint">{game.author.displayName}</span>
      </div>
    </Link>
  );
}
