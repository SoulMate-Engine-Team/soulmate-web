import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Clock, Eye } from 'lucide-react';
import { DifficultyBadge } from '../ui/Badges';
import ModuleTag from '../ui/ModuleTag';
import { formatNumber } from '../../utils/format';

export default function TutorialCard({ tutorial }) {
  return (
    <Link to={`/tutorials/${tutorial.id}`} className="group flex flex-col rounded-xl border border-ink-700 bg-ink-850 p-5 transition-colors hover:border-ink-500">
      <div className="flex items-center gap-2">
        <DifficultyBadge difficulty={tutorial.difficulty} />
        <span className="inline-flex items-center gap-1 text-xs text-paper-faint"><Clock size={12} /> {tutorial.estimatedMinutes} min</span>
        <span className="ml-auto flex gap-1.5 text-paper-muted">
          {tutorial.isCompleted && <CheckCircle2 size={16} className="text-mint" aria-label="Completed" />}
          {tutorial.isBookmarked && <Bookmark size={16} className="fill-lilac-400 text-lilac-400" aria-label="Bookmarked" />}
        </span>
      </div>
      <h3 className="mt-3 font-display text-lg font-bold leading-snug group-hover:text-lilac-200">{tutorial.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-paper-muted">{tutorial.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tutorial.modules.slice(0, 3).map((m) => <ModuleTag key={m} slug={m} />)}
        {tutorial.modules.length > 3 && <span className="text-xs text-paper-faint">+{tutorial.modules.length - 3}</span>}
      </div>
      <div className="mt-auto flex items-center gap-4 pt-4 text-xs text-paper-faint">
        <span>{tutorial.author.displayName}</span>
        <span className="ml-auto inline-flex items-center gap-1"><Eye size={12} /> {formatNumber(tutorial.viewCount)}</span>
        <span className="inline-flex items-center gap-1"><CheckCircle2 size={12} /> {formatNumber(tutorial.completionCount)}</span>
      </div>
    </Link>
  );
}
