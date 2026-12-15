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
    <li className="flex gap-3 border-b border-dotted border-line px-5 py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="micro text-ink-faint">
          <Link to={`/u/${who.username}`} className="normal-case tracking-normal text-ink hover:text-channel">{who.displayName}</Link> · <span className="normal-case tracking-normal">{where}</span> · {formatDate(when)}
        </p>
        <div className="mt-2 text-body-sm">{children}</div>
      </div>
      <ConfirmButton className="btn-ghost btn-sm text-signal" confirmLabel="Delete?" onConfirm={onDelete}>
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
  if (loading && !data) return <Spinner label="Loading activity" />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="panel">
        <div className="panel-head"><h2 className="label mb-0">Latest reviews</h2></div>
        <ul>
          {data.reviews.length === 0 && <li className="log px-5 py-4 text-ink-faint">No reviews on disk</li>}
          {data.reviews.map((r) => (
            <Item key={r.id} who={r.author} when={r.updatedAt} where={<Link className="link" to={`/games/${r.gameId}`}>{r.game.title}</Link>}
              onDelete={run(() => gameService.deleteReview(r.id), 'Review deleted')}>
              <StarRating value={r.rating} size={10} />
              {r.body && <p className="mt-2 text-ink-muted">{r.body}</p>}
            </Item>
          ))}
        </ul>
      </section>
      <section className="panel">
        <div className="panel-head"><h2 className="label mb-0">Latest tutorial comments</h2></div>
        <ul>
          {data.comments.length === 0 && <li className="log px-5 py-4 text-ink-faint">No comments on disk</li>}
          {data.comments.map((c) => (
            <Item key={c.id} who={c.author} when={c.createdAt} where={<Link className="link" to={`/tutorials/${c.tutorialId}`}>{c.tutorial.title}</Link>}
              onDelete={run(() => tutorialService.deleteComment(c.id), 'Comment deleted')}>
              <p className="text-ink-muted">{c.body}</p>
            </Item>
          ))}
        </ul>
      </section>
    </div>
  );
}
