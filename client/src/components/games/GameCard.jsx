import { Link } from 'react-router-dom';
import { Download, Star } from 'lucide-react';
import GameCover from './GameCover';
import { StatusBadge } from '../ui/Badges';
import { formatNumber } from '../../utils/format';

export default function GameCard({ game, showStatus = false }) {
  return (
    <Link
      to={`/games/${game.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-ink-700 bg-ink-850 transition-colors hover:border-ink-500"
    >
      <GameCover game={game} />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold leading-snug group-hover:text-lilac-200">{game.title}</h3>
          {showStatus ? <StatusBadge status={game.status} /> : game.isOfficial && (
            <span className="shrink-0 rounded-full border border-lilac-400/40 px-2 py-0.5 text-xs text-lilac-300">Official</span>
          )}
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-paper-muted">{game.tagline}</p>
        <div className="mt-auto flex items-center gap-4 pt-4 text-sm text-paper-muted">
          <span className="inline-flex items-center gap-1">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            {game.reviewCount ? game.rating.toFixed(1) : 'No reviews'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Download size={14} className="text-amber-400" /> {formatNumber(game.downloadCount)}
          </span>
          <span className="ml-auto truncate text-paper-faint">{game.author.displayName}</span>
        </div>
      </div>
    </Link>
  );
}
