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
      <PageHeader title="Engine changelog">
        What changed in each version of Soul-Mate. New releases on GitHub appear here automatically.
      </PageHeader>
      {loading && <Spinner />}
      {error && <div className="mt-8"><ErrorState error={error} onRetry={reload} /></div>}
      {data && data.length === 0 && <div className="mt-8"><EmptyState title="No releases yet" /></div>}
      {data && data.length > 0 && (
        <ol className="relative mt-10 border-l border-ink-700">
          {data.map((e) => (
            <li key={e.id} className="mb-12 ml-6 sm:ml-8">
              <span className="absolute -left-[5px] mt-2 h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-mono text-lg text-amber-400">{e.version}</span>
                <time className="text-sm text-paper-faint" dateTime={e.releaseDate}>{formatDate(e.releaseDate)}</time>
                <span className="text-xs text-paper-faint">{SOURCE_LABEL[e.source]}</span>
              </div>
              <h2 className="mt-1 text-2xl font-bold">{e.title}</h2>
              {e.body && <Markdown className="mt-3">{e.body}</Markdown>}
              {e.url && (
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="link mt-3 inline-flex items-center gap-1 text-sm">
                  View on GitHub <ExternalLink size={13} />
                </a>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
