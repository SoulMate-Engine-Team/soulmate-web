import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, X } from 'lucide-react';
import PageHeader from '../components/layout/PageHeader';
import GameCard from '../components/games/GameCard';
import ModuleTag from '../components/ui/ModuleTag';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Tabs from '../components/ui/Tabs';
import { useAsync } from '../hooks/useAsync';
import { useDebounce } from '../hooks/useDebounce';
import { useModules } from '../hooks/useModules';
import { useAuth } from '../context/AuthContext';
import { gameService } from '../services/gameService';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'downloads', label: 'Most downloaded' },
  { value: 'rating', label: 'Top rated' },
  { value: 'newest', label: 'Newest' }
];

export default function GamesPage() {
  const { user } = useAuth();
  const modules = useModules();
  // Filters live in the URL so a filtered view can be shared or bookmarked
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounce(search);
  const selected = params.get('modules') ? params.get('modules').split(',') : [];
  const sort = params.get('sort') || 'featured';
  const source = params.get('source') || 'all';

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // Write the debounced search into the URL; the fetch below reacts to the URL only
  useEffect(() => {
    if ((params.get('search') || '') !== debounced) update({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const toggleModule = (slug) => {
    const list = selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug];
    update({ modules: list.join(',') });
  };

  const { data: games, loading, error, reload } = useAsync(
    () => gameService.list({
      search: params.get('search') || undefined,
      modules: selected,
      sort,
      official: source === 'all' ? undefined : source === 'official'
    }),
    [params.toString()]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader
        title="Games"
        actions={user && <Link to="/games/new" className="btn-primary"><Plus size={16} /> Submit a game</Link>}
      >
        Official demos from the core team and games from the community. Every one is built with Soul-Mate and ships for Windows and Linux.
      </PageHeader>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside className="space-y-6" aria-label="Filters">
          <div>
            <label htmlFor="game-search" className="label">Search</label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-paper-faint" />
              <input id="game-search" className="input pl-9" placeholder="Title, tagline or author" value={search}
                onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="label mb-0">Engine modules</span>
              {selected.length > 0 && (
                <button className="text-xs text-paper-faint hover:text-paper" onClick={() => update({ modules: '' })}>Clear</button>
              )}
            </div>
            <p className="mb-2 text-xs text-paper-faint">Shows games that use every module you pick.</p>
            <div className="flex flex-wrap gap-1.5">
              {modules.map((m) => (
                <ModuleTag key={m.slug} slug={m.slug} active={selected.includes(m.slug)} onClick={() => toggleModule(m.slug)} />
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={source}
              onChange={(v) => update({ source: v === 'all' ? '' : v })}
              tabs={[{ value: 'all', label: 'All' }, { value: 'official', label: 'Official' }, { value: 'community', label: 'Community' }]}
            />
            <label className="flex items-center gap-2 text-sm text-paper-muted">
              Sort
              <select className="input w-auto py-1.5" value={sort} onChange={(e) => update({ sort: e.target.value === 'featured' ? '' : e.target.value })}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {selected.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-paper-muted">
              Using
              {selected.map((s) => (
                <button key={s} onClick={() => toggleModule(s)} className="inline-flex items-center gap-1 rounded-md bg-lilac-400/15 px-2 py-0.5 font-mono text-xs text-lilac-200">
                  {s} <X size={12} />
                </button>
              ))}
            </div>
          )}

          <div className="mt-6">
            {error && <ErrorState error={error} onRetry={reload} />}
            {!error && !loading && games.length === 0 && (
              <EmptyState title="No games match these filters">Remove a module or clear the search to see more.</EmptyState>
            )}
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy={loading}>
              {(games || []).map((g) => <GameCard key={g.id} game={g} />)}
              {loading && !games && Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-ink-850" />)}
            </div>
            {games && <p className="mt-6 text-sm text-paper-faint">{games.length} game{games.length === 1 ? '' : 's'}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
