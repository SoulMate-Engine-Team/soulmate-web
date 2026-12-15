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
import { pad } from '../utils/format';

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
    <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="Section 01 · Games"
        title="games"
        actions={user && <Link to="/games/new" className="btn-primary"><Plus size={16} /> Submit a game</Link>}
      >
        Official demos from the core team and games from the community. Every one is built with Soul-Mate and ships for Windows and Linux.
      </PageHeader>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start" aria-label="Filters">
          <div>
            <label htmlFor="game-search" className="label">Search</label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
              <input id="game-search" className="input pl-9" placeholder="Title, tagline or author" value={search}
                onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="panel">
            <div className="panel-head">
              <span className="label mb-0">Engine modules</span>
              {selected.length > 0 && (
                <button className="micro font-semibold text-ink-faint hover:text-ink" onClick={() => update({ modules: '' })}>Clear</button>
              )}
            </div>
            <div className="p-4">
              <p className="mb-3 text-[12px] leading-4 text-ink-faint">Shows games that use every module you pick.</p>
              <div className="flex flex-wrap gap-1.5">
                {modules.map((m) => (
                  <ModuleTag key={m.slug} slug={m.slug} active={selected.includes(m.slug)} onClick={() => toggleModule(m.slug)} />
                ))}
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={source}
              onChange={(v) => update({ source: v === 'all' ? '' : v })}
              tabs={[{ value: 'all', label: 'All' }, { value: 'official', label: 'Official' }, { value: 'community', label: 'Community' }]}
            />
            <label className="label mb-0 flex items-center gap-3">
              Sort
              <select className="input w-auto py-[3px] normal-case tracking-normal" value={sort} onChange={(e) => update({ sort: e.target.value === 'featured' ? '' : e.target.value })}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {selected.length > 0 && (
            <div className="micro mt-4 flex flex-wrap items-center gap-2 text-ink-faint">
              Using
              {selected.map((s) => (
                <button key={s} onClick={() => toggleModule(s)} className="inline-flex h-6 items-center gap-1 bg-channel px-2 font-mono text-[12px] normal-case tracking-normal text-void" aria-label={`Remove ${s}`}>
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
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-busy={loading}>
              {(games || []).map((g) => <GameCard key={g.id} game={g} />)}
              {loading && !games && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-80" />)}
            </div>
            {games && <p className="micro mt-6 text-ink-faint">{pad(games.length)} game{games.length === 1 ? '' : 's'} on disk</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
