import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PenLine, Search } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import TutorialCard from '../components/tutorials/TutorialCard';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Tabs from '../components/ui/Tabs';
import { useAsync } from '../hooks/useAsync';
import { useDebounce } from '../hooks/useDebounce';
import { useModules } from '../hooks/useModules';
import { useAuth } from '../context/AuthContext';
import { tutorialService } from '../services/tutorialService';
import { DIFFICULTIES } from '../utils/format';

const QuestMap = lazy(() => import('../components/tutorials/QuestMap'));

export default function TutorialsPage() {
  const { user } = useAuth();
  const modules = useModules();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounce(search);
  const difficulty = params.get('difficulty') || '';
  const module = params.get('module') || '';
  const sort = params.get('sort') || 'difficulty';
  const view = params.get('view') === 'map' ? 'map' : 'list';

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('search') || '') !== debounced) update({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, loading, error, reload } = useAsync(
    () => tutorialService.list({ search: params.get('search') || undefined, difficulty, module, sort }),
    [params.toString()]
  );

  return (
    <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="Section 02 · Tutorials"
        title="tutorials"
        actions={user && <Link to="/tutorials/new" className="btn-primary"><PenLine size={16} /> Write a tutorial</Link>}
      >
        Step-by-step guides from the core team and the community. Sign in to bookmark guides and track the ones you finish.
      </PageHeader>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
        <Tabs
          value={difficulty}
          onChange={(v) => update({ difficulty: v })}
          tabs={[{ value: '', label: 'All levels' }, ...DIFFICULTIES.map((d) => ({ value: d.value, label: d.label }))]}
        />
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input className="input pl-9" placeholder="Search tutorials" aria-label="Search tutorials" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input lg:w-48" aria-label="Filter by module" value={module} onChange={(e) => update({ module: e.target.value })}>
          <option value="">Any module</option>
          {modules.map((m) => <option key={m.slug} value={m.slug}>{m.slug}</option>)}
        </select>
        <select className="input lg:w-40" aria-label="Sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'difficulty' ? '' : e.target.value })}>
          <option value="difficulty">Easiest first</option>
          <option value="popular">Most viewed</option>
          <option value="newest">Newest</option>
          <option value="title">A to Z</option>
        </select>
      </div>

      <div className="mt-6">
        <Tabs value={view} onChange={(v) => update({ view: v === 'map' ? 'map' : '' })} tabs={[{ value: 'list', label: 'List' }, { value: 'map', label: 'Quest map' }]} />
      </div>

      {view === 'map' && data && (
        <div className="mt-8">
          <Suspense fallback={<div className="skeleton h-96" />}>
            <QuestMap tutorials={data} />
          </Suspense>
        </div>
      )}

      <div className={`mt-8 ${view === 'map' ? 'hidden' : ''}`}>
        {error && <ErrorState error={error} onRetry={reload} />}
        {!error && !loading && data.length === 0 && (
          <EmptyState title="No tutorials match" action={user && <Link to="/tutorials/new" className="btn-secondary">Write the first one</Link>}>
            Try another level or clear the search.
          </EmptyState>
        )}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy={loading}>
          {(data || []).map((t) => <TutorialCard key={t.id} tutorial={t} />)}
          {loading && !data && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-56" />)}
        </div>
        {data && <p className="micro mt-6 text-ink-faint">{String(data.length).padStart(2, '0')} tutorial{data.length === 1 ? '' : 's'} on disk</p>}
      </div>
    </div>
  );
}
