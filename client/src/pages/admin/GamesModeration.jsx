import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import GameCover from '../../components/games/GameCover';
import ModuleTag from '../../components/ui/ModuleTag';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Tabs from '../../components/ui/Tabs';
import { StatusBadge } from '../../components/ui/Badges';
import { formatDate } from '../../utils/format';

function GameRow({ game, onDone }) {
  const toast = useToast();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const setStatus = async (status) => {
    setBusy(true);
    try {
      await adminService.setGameStatus(game.id, status, status === 'rejected' ? reason : undefined);
      toast({ approved: 'Game approved', featured: 'Game featured', rejected: 'Game rejected', pending: 'Moved back to review' }[status]);
      onDone();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="panel grid gap-5 p-4 sm:grid-cols-[200px_1fr]">
      <Link to={`/games/${game.id}`} className="block border border-line-strong"><GameCover game={game} /></Link>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={`/games/${game.id}`} className="text-title-sm font-display font-extrabold hover:text-channel">{game.title}</Link>
          <StatusBadge status={game.status} />
          {game.isOfficial && <span className="tag-channel">Official</span>}
        </div>
        <p className="micro mt-2 text-ink-faint">
          By <Link to={`/u/${game.author.username}`} className="link normal-case tracking-normal">{game.author.displayName}</Link> · submitted {formatDate(game.createdAt)}
        </p>
        <p className="mt-2 text-body-sm text-ink-muted">{game.tagline}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{game.modules.map((m) => <ModuleTag key={m} slug={m} />)}</div>
        <p className="micro mt-3 text-ink-faint">
          Links · {[game.windowsUrl && 'Windows', game.linuxUrl && 'Linux', game.githubUrl && 'GitHub'].filter(Boolean).join(' · ') || 'none'}
        </p>

        {rejecting ? (
          <div className="mt-4 space-y-3">
            <textarea className="input min-h-16" placeholder="Tell the developer what to fix" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Rejection reason" />
            <div className="flex gap-3">
              <button className="btn-danger btn-sm" disabled={!reason.trim() || busy} onClick={() => setStatus('rejected')}>Reject with this reason</button>
              <button className="btn-ghost btn-sm" onClick={() => setRejecting(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            {game.status !== 'approved' && <button className="btn-primary btn-sm" disabled={busy} onClick={() => setStatus('approved')}>Approve</button>}
            {game.status !== 'featured' && <button className="btn-secondary btn-sm" disabled={busy} onClick={() => setStatus('featured')}>Feature</button>}
            {game.status !== 'rejected' && <button className="btn-danger btn-sm" disabled={busy} onClick={() => setRejecting(true)}>Reject</button>}
            {game.status !== 'pending' && <button className="btn-ghost btn-sm" disabled={busy} onClick={() => setStatus('pending')}>Move to review</button>}
          </div>
        )}
      </div>
    </li>
  );
}

export default function GamesModeration({ onChange }) {
  const [status, setStatus] = useState('pending');
  const { data, loading, reload } = useAsync(() => adminService.games(status), [status]);
  const done = () => {
    reload();
    onChange?.();
  };
  return (
    <div>
      <Tabs value={status} onChange={setStatus} tabs={[
        { value: 'pending', label: 'Waiting for review' },
        { value: 'featured', label: 'Featured' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' }
      ]} />
      <div className="mt-6">
        {loading && !data ? <Spinner label="Loading queue" /> : data.length === 0 ? (
          <EmptyState title={status === 'pending' ? 'Review queue empty' : `No ${status} games`}>
            {status === 'pending' && 'New submissions from developers will show up here.'}
          </EmptyState>
        ) : (
          <ul className="space-y-4">{data.map((g) => <GameRow key={g.id} game={g} onDone={done} />)}</ul>
        )}
      </div>
    </div>
  );
}
