import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/layout/PageHeader';
import GameCard from '../components/games/GameCard';
import TutorialCard from '../components/tutorials/TutorialCard';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Tabs from '../components/ui/Tabs';
import { useAsync } from '../hooks/useAsync';
import { userService } from '../services/userService';

export default function LibraryPage() {
  const { data, loading, error, reload } = useAsync(() => userService.library(), []);
  const [tab, setTab] = useState('bookmarks');

  return (
    <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
      <PageHeader eyebrow="Account · library" title="my library">Tutorials you bookmarked, games you favourited and guides you finished.</PageHeader>
      {loading && !data && <Spinner label="Loading library" />}
      {error && <div className="mt-8"><ErrorState error={error} onRetry={reload} /></div>}
      {data && (
        <div className="mt-8">
          <Tabs value={tab} onChange={setTab} tabs={[
            { value: 'bookmarks', label: 'Bookmarked tutorials', count: data.bookmarks.length },
            { value: 'favorites', label: 'Favourite games', count: data.favorites.length },
            { value: 'completed', label: 'Completed', count: data.completed.length }
          ]} />
          <div className="mt-6">
            {tab === 'bookmarks' && (data.bookmarks.length ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.bookmarks.map((t) => <TutorialCard key={t.id} tutorial={t} />)}</div>
            ) : (
              <EmptyState title="No bookmarks yet" action={<Link to="/tutorials" className="btn-secondary">Browse tutorials</Link>}>
                Press Bookmark on any tutorial to keep it here.
              </EmptyState>
            ))}
            {tab === 'favorites' && (data.favorites.length ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.favorites.map((g) => <GameCard key={g.id} game={g} />)}</div>
            ) : (
              <EmptyState title="No favourite games yet" action={<Link to="/games" className="btn-secondary">Browse games</Link>}>
                Press Add to favourites on any game to keep it here.
              </EmptyState>
            ))}
            {tab === 'completed' && (data.completed.length ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.completed.map((t) => <TutorialCard key={t.id} tutorial={t} />)}</div>
            ) : (
              <EmptyState title="Nothing finished yet">Reach the last step of a tutorial and press Mark as complete.</EmptyState>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
