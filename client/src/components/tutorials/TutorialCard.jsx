import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2 } from 'lucide-react';
import { DifficultyBadge } from '../ui/Badges';
import ModuleTag from '../ui/ModuleTag';
import { formatNumber } from '../../utils/format';

// Tutorial tile: always in the tutorials channel, whatever page it sits on
export default function TutorialCard({ tutorial }) {
  return (
    <Link
      to={`/tutorials/${tutorial.id}`}
      data-channel="tutorials"
      className="group relative flex flex-col gap-3 border border-line-strong bg-surface p-4 transition-colors duration-fast ease-step hover:border-channel hover:shadow-bloom focus-visible:border-channel focus-visible:shadow-bloom"
    >
      <span className="absolute -left-px -top-px h-1 w-8 bg-channel" aria-hidden="true" />
      <div className="flex items-center gap-3">
        <DifficultyBadge difficulty={tutorial.difficulty} />
        <span className="micro text-ink-faint">{tutorial.estimatedMinutes} min</span>
        <span className="ml-auto flex gap-2 text-channel">
          {tutorial.isCompleted && <CheckCircle2 size={16} aria-label="Completed" />}
          {tutorial.isBookmarked && <Bookmark size={16} className="fill-channel" aria-label="Bookmarked" />}
        </span>
      </div>
      <h3 className="glitch text-title-sm font-bold">{tutorial.title}</h3>
      <p className="line-clamp-2 text-body-sm text-ink-muted">{tutorial.summary}</p>
      <div className="flex flex-wrap gap-1.5">
        {tutorial.modules.slice(0, 3).map((m) => <ModuleTag key={m} slug={m} />)}
        {tutorial.modules.length > 3 && <span className="micro self-center text-ink-faint">+{tutorial.modules.length - 3}</span>}
      </div>
      <div className="micro mt-auto flex items-center gap-4 border-t border-dashed border-line-strong pt-3 text-ink-faint">
        <span className="truncate normal-case tracking-normal">{tutorial.author.displayName}</span>
        <span className="ml-auto">Views <span className="text-ink">{formatNumber(tutorial.viewCount)}</span></span>
        <span>Done <span className="text-ink">{formatNumber(tutorial.completionCount)}</span></span>
      </div>
    </Link>
  );
}
