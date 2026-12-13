import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import { gameService } from '../../services/gameService';
import { tutorialService } from '../../services/tutorialService';
import Spinner from '../../components/ui/Spinner';
import StarRating from '../../components/ui/StarRating';
import ConfirmButton from '../../components/ui/ConfirmButton';
import { formatDate } from '../../utils/format';

function Item({ who, where, when, children, onDelete }) {
  return (
    <li className="flex gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-paper-faint">
          <Link to={`/u/${who.username}`} className="text-paper-muted hover:text-paper">{who.displayName}</Link> on {where}, {formatDate(when)}
        </p>
        <div className="mt-1 text-sm">{children}</div>
      </div>
      <ConfirmButton className="btn-ghost h-8 px-2 text-xs text-coral" confirmLabel="Delete?" onConfirm={onDelete}>
        <Trash2 size={14} /><span className="sr-only">Delete</span>
      </ConfirmButton>
    </li>
  );
}

export default function ActivityAdmin() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => adminService.activity(), []);
  const run = (fn, msg) => async () => {
    try {
      await fn();
      toast(msg);
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  if (loading && !data) return <Spinner />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="panel p-5">
        <h2 className="text-lg font-bold">Latest reviews</h2>
        <ul className="mt-2 divide-y divide-ink-700">
          {data.reviews.length === 0 && <li className="py-3 text-sm text-paper-muted">No reviews yet.</li>}
          {data.reviews.map((r) => (
            <Item key={r.id} who={r.author} when={r.updatedAt} where={<Link className="link" to={`/games/${r.gameId}`}>{r.game.title}</Link>}
              onDelete={run(() => gameService.deleteReview(r.id), 'Review deleted')}>
              <StarRating value={r.rating} size={12} />
              {r.body && <p className="mt-1 text-paper-muted">{r.body}</p>}
            </Item>
          ))}
        </ul>
      </section>
      <section className="panel p-5">
        <h2 className="text-lg font-bold">Latest tutorial comments</h2>
        <ul className="mt-2 divide-y divide-ink-700">
          {data.comments.length === 0 && <li className="py-3 text-sm text-paper-muted">No comments yet.</li>}
          {data.comments.map((c) => (
            <Item key={c.id} who={c.author} when={c.createdAt} where={<Link className="link" to={`/tutorials/${c.tutorialId}`}>{c.tutorial.title}</Link>}
              onDelete={run(() => tutorialService.deleteComment(c.id), 'Comment deleted')}>
              <p className="text-paper-muted">{c.body}</p>
            </Item>
          ))}
        </ul>
      </section>
    </div>
  );
}
