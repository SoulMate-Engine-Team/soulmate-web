import { ExternalLink } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import Markdown from '../components/ui/Markdown';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { useAsync } from '../hooks/useAsync';
import { changelogService } from '../services/changelogService';
import { formatDate } from '../utils/format';

const SOURCE_LABEL = {
  manual: 'Written by the core team',
  'github-release': 'GitHub release',
  'github-commit': 'GitHub commit'
};

export default function ChangelogPage() {
  const { data, loading, error, reload } = useAsync(() => changelogService.list(), []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow="Section 03 · Changelog" title="engine changelog">
        What changed in each version of Soul-Mate. New releases on GitHub appear here automatically.
      </PageHeader>
      {loading && <Spinner label="Reading release log" />}
      {error && <div className="mt-8"><ErrorState error={error} onRetry={reload} /></div>}
      {data && data.length === 0 && <div className="mt-8"><EmptyState title="No releases on disk" /></div>}
      {data && data.length > 0 && (
        <ol className="relative mt-12 border-l-2 border-line-strong">
          {data.map((e, i) => (
            <li key={e.id} className="relative mb-12 pl-8 sm:pl-10">
              <span className={`absolute -left-[7px] top-1 h-3 w-3 ${i === 0 ? 'bg-channel' : 'border-2 border-line-strong bg-void'}`} aria-hidden="true" />
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <span className={`pixel text-px-md ${i === 0 ? 'aberr text-channel' : 'text-ink'}`}>{e.version}</span>
                <time className="micro text-ink-faint" dateTime={e.releaseDate}>{formatDate(e.releaseDate)}</time>
                <span className="tag">{SOURCE_LABEL[e.source]}</span>
                {i === 0 && <span className="tag-channel">Latest</span>}
              </div>
              <h2 className="mt-3 text-title">{e.title}</h2>
              {e.body && <Markdown className="mt-4">{e.body}</Markdown>}
              {e.url && (
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="btn-ghost -ml-3 mt-3">
                  &gt; View on GitHub <ExternalLink size={14} />
                </a>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
