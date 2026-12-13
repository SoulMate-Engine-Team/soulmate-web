import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, GitBranch, Heart, Pencil, Trash2, Eye } from 'lucide-react';
import GameCover from '../components/games/GameCover';
import ReviewSection from '../components/games/ReviewSection';
import Markdown from '../components/ui/Markdown';
import ModuleTag from '../components/ui/ModuleTag';
import StarRating from '../components/ui/StarRating';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import ConfirmButton from '../components/ui/ConfirmButton';
import { StatusBadge } from '../components/ui/Badges';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { gameService } from '../services/gameService';
import { downloadUrl } from '../services/api';
import { embedUrl, formatDate, formatNumber } from '../utils/format';

function Stat({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-sm text-paper-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export default function GameDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: game, loading, error, reload, setData } = useAsync(() => gameService.get(id), [id]);

  if (loading && !game) return <div className="mx-auto max-w-6xl px-6"><Spinner /></div>;
  if (error) return <div className="mx-auto max-w-6xl px-6 py-16"><ErrorState error={error} /></div>;

  const canEdit = user && (isAdmin || user.id === game.author.id);
  const video = embedUrl(game.videoUrl);

  const toggleFavorite = async () => {
    if (!user) return navigate('/login', { state: { from: `/games/${id}` } });
    const on = !game.isFavorited;
    setData((g) => ({ ...g, isFavorited: on }));
    try {
      await gameService.setFavorite(game.id, on);
      toast(on ? 'Added to favourites' : 'Removed from favourites');
    } catch (e) {
      setData((g) => ({ ...g, isFavorited: !on }));
      toast(e.message, 'error');
    }
  };

  const remove = async () => {
    try {
      await gameService.remove(game.id);
      toast('Game deleted');
      navigate('/games');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  // The download link hits the API, which counts it and redirects to the binary
  const countDownload = () => setData((g) => ({ ...g, downloadCount: g.downloadCount + 1 }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {game.status !== 'approved' && game.status !== 'featured' && (
        <div className={`mb-6 rounded-xl border px-5 py-4 text-sm ${game.status === 'rejected' ? 'border-coral/30 bg-coral/5' : 'border-amber-400/30 bg-amber-400/5'}`}>
          {game.status === 'pending' && 'This game is waiting for a core maintainer to review it. Only you and the admins can see it.'}
          {game.status === 'rejected' && (
            <>
              <p className="font-semibold text-coral">This submission was not approved.</p>
              {game.rejectionReason && <p className="mt-1 text-paper-muted">Reason: {game.rejectionReason}</p>}
              <p className="mt-1 text-paper-muted">Edit the game to fix it and it will go back into the review queue.</p>
            </>
          )}
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {game.isOfficial && <span className="rounded-full border border-lilac-400/40 px-2 py-0.5 text-xs text-lilac-300">Official demo</span>}
            {canEdit && <StatusBadge status={game.status} />}
          </div>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{game.title}</h1>
          <p className="mt-2 text-lg text-paper-muted">{game.tagline}</p>
          <p className="mt-3 text-sm text-paper-muted">
            By <Link to={`/u/${game.author.username}`} className="link">{game.author.displayName}</Link>
          </p>

          <div className="mt-8 overflow-hidden rounded-xl border border-ink-700">
            {video ? (
              <div className="aspect-video">
                <iframe src={video} title={`${game.title} gameplay video`} className="h-full w-full" allowFullScreen loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" />
              </div>
            ) : (
              <GameCover game={game} />
            )}
          </div>

          <div className="mt-10">
            <Markdown>{game.description || '_No description yet._'}</Markdown>
          </div>

          <ReviewSection game={game} onChange={reload} />
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-5">
            <h2 className="text-sm font-semibold text-paper-muted">Download</h2>
            <div className="mt-3 flex flex-col gap-2">
              {game.windowsUrl ? (
                <a href={downloadUrl(game.id, 'windows')} onClick={countDownload} className="btn-primary justify-between">
                  Windows <Download size={16} />
                </a>
              ) : <span className="btn-secondary justify-between opacity-50">No Windows build</span>}
              {game.linuxUrl ? (
                <a href={downloadUrl(game.id, 'linux')} onClick={countDownload} className="btn-secondary justify-between">
                  Linux <Download size={16} />
                </a>
              ) : <span className="btn-secondary justify-between opacity-50">No Linux build</span>}
              {game.githubUrl && (
                <a href={game.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost justify-between">
                  Source on GitHub <GitBranch size={16} />
                </a>
              )}
            </div>
            <button onClick={toggleFavorite} aria-pressed={game.isFavorited}
              className={`btn mt-4 w-full border ${game.isFavorited ? 'border-coral/40 text-coral' : 'border-ink-600 text-paper-muted hover:text-paper'}`}>
              <Heart size={16} className={game.isFavorited ? 'fill-coral' : ''} />
              {game.isFavorited ? 'In your favourites' : 'Add to favourites'}
            </button>
          </div>

          <dl className="panel divide-y divide-ink-700 px-5 py-2">
            <Stat label="Rating">
              <span className="inline-flex items-center gap-2"><StarRating value={game.rating} size={13} /> {game.reviewCount ? game.rating.toFixed(1) : '–'}</span>
            </Stat>
            <Stat label="Downloads"><span className="text-amber-400">{formatNumber(game.downloadCount)}</span></Stat>
            <Stat label="Views"><span className="inline-flex items-center gap-1"><Eye size={14} /> {formatNumber(game.viewCount)}</span></Stat>
            <Stat label="Version"><span className="font-mono text-sm">{game.version}</span></Stat>
            <Stat label="Updated">{formatDate(game.updatedAt)}</Stat>
          </dl>

          <div className="panel p-5">
            <h2 className="text-sm font-semibold text-paper-muted">Engine modules used</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {game.modules.map((m) => (
                <Link key={m} to={`/games?modules=${m}`}><ModuleTag slug={m} /></Link>
              ))}
              {game.modules.length === 0 && <span className="text-sm text-paper-faint">Not specified</span>}
            </div>
          </div>

          {canEdit && (
            <div className="flex gap-2">
              <Link to={`/games/${game.id}/edit`} className="btn-secondary flex-1"><Pencil size={15} /> Edit</Link>
              <ConfirmButton className="btn-danger flex-1" confirmLabel="Delete for good?" onConfirm={remove}>
                <Trash2 size={15} /> Delete
              </ConfirmButton>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
