import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, GitBranch, Heart, Pencil, Trash2 } from 'lucide-react';
import GameCover from '../components/games/GameCover';
import GameGif from '../components/games/GameGif';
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
import { gifForGame } from '../data/demoGifs';
import { embedUrl, formatDate, formatNumber, pad } from '../utils/format';

function Stat({ label, children }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 border-b border-dotted border-line px-5 last:border-b-0">
      <dt className="micro text-ink-faint">{label}</dt>
      <dd className="text-right font-mono text-data font-medium tabular-nums text-ink">{children}</dd>
    </div>
  );
}

function PanelHead({ children }) {
  return <div className="panel-head"><span className="label mb-0">{children}</span></div>;
}

export default function GameDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: game, loading, error, reload, setData } = useAsync(() => gameService.get(id), [id]);

  if (loading && !game) return <div className="mx-auto max-w-container px-4 sm:px-6"><Spinner label="Loading cartridge" /></div>;
  if (error) return <div className="mx-auto max-w-container px-4 py-16 sm:px-6"><ErrorState error={error} /></div>;

  const canEdit = user && (isAdmin || user.id === game.author.id);
  const video = embedUrl(game.videoUrl);
  const gif = gifForGame(game);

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
  const rejected = game.status === 'rejected';

  return (
    <div className="mx-auto max-w-container px-4 py-10 sm:px-6">
      {game.status !== 'approved' && game.status !== 'featured' && (
        <div className={`mb-8 grid grid-cols-[16px_1fr] gap-4 border bg-surface pr-5 ${rejected ? 'border-signal' : 'border-hazard'}`} role="status">
          <span className={`self-stretch ${rejected ? 'signal-stripes' : 'hazard-stripes'}`} aria-hidden="true" />
          <div className="py-4">
            {game.status === 'pending' && (
              <p className="log text-ink">Awaiting review · only you and the core maintainers can see this game</p>
            )}
            {rejected && (
              <>
                <p className="log text-signal">Submission not approved</p>
                {game.rejectionReason && <p className="mt-2 text-body-sm text-ink-muted">Reason: {game.rejectionReason}</p>}
                <p className="mt-1 text-body-sm text-ink-muted">Edit the game to fix it and it goes back into the review queue.</p>
              </>
            )}
          </div>
        </div>
      )}

      <Link to="/games" className="btn-ghost -ml-3">&lt; All games</Link>

      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="micro flex flex-wrap items-center gap-3 text-ink-faint">
            <span>Cart-{pad(game.id ?? 0, 3)}</span>
            {game.isOfficial && <span className="tag-channel">Official demo</span>}
            {canEdit && <StatusBadge status={game.status} />}
          </div>
          <h1 className="mt-4 text-headline-md sm:text-headline-lg">{game.title}</h1>
          <p className="mt-4 max-w-prose text-ink-muted">{game.tagline}</p>
          <p className="micro mt-4 text-ink-faint">
            By <Link to={`/u/${game.author.username}`} className="link normal-case tracking-normal">{game.author.displayName}</Link>
          </p>

          <figure className="mt-8">
            <div className="panel well p-4">
              {video ? (
                <div className="aspect-video border border-line-strong">
                  <iframe src={video} title={`${game.title} gameplay video`} className="h-full w-full" allowFullScreen loading="lazy"
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" />
                </div>
              ) : gif ? (
                <GameGif src={gif} title={game.title} className="border border-line-strong" />
              ) : (
                <GameCover game={game} className="border border-line-strong" />
              )}
            </div>
            <figcaption className="micro mt-2 flex justify-between text-ink-faint">
              <span>{video ? 'Gameplay video' : gif ? 'Gameplay' : 'Cover'} · v{game.version}</span>
              <span>Fig. 01</span>
            </figcaption>
          </figure>

          <div className="mt-12">
            <Markdown>{game.description || '_No description yet._'}</Markdown>
          </div>

          <ReviewSection game={game} onChange={reload} />
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <div className="panel">
            <PanelHead>Download</PanelHead>
            <div className="flex flex-col gap-3 p-5">
              {game.windowsUrl ? (
                <a href={downloadUrl(game.id, 'windows')} onClick={countDownload} className="btn-primary justify-between">
                  Windows <Download size={16} />
                </a>
              ) : <span className="btn-secondary pointer-events-none justify-between opacity-[0.38]">No Windows build</span>}
              {game.linuxUrl ? (
                <a href={downloadUrl(game.id, 'linux')} onClick={countDownload} className="btn-secondary justify-between">
                  Linux <Download size={16} />
                </a>
              ) : <span className="btn-secondary pointer-events-none justify-between opacity-[0.38]">No Linux build</span>}
              {game.githubUrl && (
                <a href={game.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost justify-between">
                  Source on GitHub <GitBranch size={16} />
                </a>
              )}
              <button onClick={toggleFavorite} aria-pressed={game.isFavorited}
                className={`btn-secondary mt-2 justify-between ${game.isFavorited ? 'text-channel' : ''}`}>
                {game.isFavorited ? 'In your favourites' : 'Add to favourites'}
                <Heart size={16} className={game.isFavorited ? 'fill-channel' : ''} />
              </button>
            </div>
          </div>

          <dl className="panel">
            <PanelHead>Spec</PanelHead>
            <Stat label="Rating">
              <span className="inline-flex items-center gap-2"><StarRating value={game.rating || 0} size={10} /> {game.reviewCount ? game.rating.toFixed(1) : '–'}</span>
            </Stat>
            <Stat label="Downloads"><span className="text-channel">{formatNumber(game.downloadCount)}</span></Stat>
            <Stat label="Views">{formatNumber(game.viewCount)}</Stat>
            <Stat label="Version">v{game.version}</Stat>
            <Stat label="Updated"><span className="uppercase">{formatDate(game.updatedAt)}</span></Stat>
          </dl>

          <div className="panel">
            <PanelHead>Engine modules used</PanelHead>
            <div className="flex flex-wrap gap-1.5 p-5">
              {game.modules.map((m) => (
                <Link key={m} to={`/games?modules=${m}`}><ModuleTag slug={m} /></Link>
              ))}
              {game.modules.length === 0 && <span className="log text-ink-faint">Not specified</span>}
            </div>
          </div>

          {canEdit && (
            <div className="grid grid-cols-2 gap-3">
              <Link to={`/games/${game.id}/edit`} className="btn-secondary"><Pencil size={14} /> Edit</Link>
              <ConfirmButton className="btn-danger" confirmLabel="Sure?" onConfirm={remove}>
                <Trash2 size={14} /> Delete
              </ConfirmButton>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
