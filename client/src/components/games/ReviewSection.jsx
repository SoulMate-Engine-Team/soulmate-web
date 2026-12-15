import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import StarRating from '../ui/StarRating';
import Avatar from '../ui/Avatar';
import ConfirmButton from '../ui/ConfirmButton';
import Spinner from '../ui/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { gameService } from '../../services/gameService';
import { formatDate } from '../../utils/format';

// Rating distribution as segmented bars (6px segments, 2px gaps)
function Distribution({ reviews }) {
  const counts = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length }));
  const max = Math.max(1, ...counts.map((x) => x.c));
  return (
    <div className="space-y-2">
      {counts.map(({ n, c }) => (
        <div key={n} className="flex items-center gap-3">
          <span className="pixel w-3 text-px-sm text-ink-faint">{n}</span>
          <div className="h-3 flex-1 border border-line-strong bg-sunken p-px">
            <div className="segments h-full" style={{ width: `${(c / max) * 100}%` }} />
          </div>
          <span className="micro w-6 text-right tabular-nums text-ink-muted">{String(c).padStart(2, '0')}</span>
        </div>
      ))}
    </div>
  );
}

export default function ReviewSection({ game, onChange }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const { data: reviews, loading, reload } = useAsync(() => gameService.reviews(game.id), [game.id]);
  const mine = reviews?.find((r) => r.author.id === user?.id);
  const [form, setForm] = useState(null); // null = not editing
  const [saving, setSaving] = useState(false);

  const startEditing = () => setForm({ rating: mine?.rating || 0, body: mine?.body || '' });

  const save = async (e) => {
    e.preventDefault();
    if (!form.rating) return toast('Pick a rating first', 'error');
    setSaving(true);
    try {
      await gameService.saveReview(game.id, form);
      toast(mine ? 'Review updated' : 'Review posted');
      setForm(null);
      reload();
      onChange?.();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    try {
      await gameService.deleteReview(id);
      toast('Review deleted');
      reload();
      onChange?.();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const isAuthor = user?.id === game.author.id;

  return (
    <section aria-labelledby="reviews-heading" className="mt-16">
      <h2 id="reviews-heading" className="headline border-b border-line-strong pb-4 text-headline-md">reviews</h2>
      <div className="mt-8 grid gap-8 md:grid-cols-[220px_1fr]">
        <div>
          <p className="micro text-ink-faint">Average</p>
          <p className="pixel aberr mt-2 text-px-lg font-bold text-channel">{game.reviewCount ? game.rating.toFixed(1) : '0.0'}</p>
          <div className="mt-3"><StarRating value={game.rating || 0} size={14} /></div>
          <p className="micro mt-2 text-ink-muted">{String(game.reviewCount).padStart(2, '0')} review{game.reviewCount === 1 ? '' : 's'}</p>
          {reviews && reviews.length > 0 && <div className="mt-6"><Distribution reviews={reviews} /></div>}
        </div>

        <div>
          {!user && (
            <p className="border border-dashed border-line-strong p-4 text-body-sm text-ink-muted">
              <Link to="/login" className="link">Sign in</Link> to rate this game and write a review.
            </p>
          )}
          {user && !isAuthor && !form && (
            <button className="btn-secondary" onClick={startEditing}>{mine ? 'Edit your review' : 'Write a review'}</button>
          )}
          {form && (
            <form onSubmit={save} className="panel space-y-4 p-5">
              <div>
                <span className="label">Your rating</span>
                <StarRating value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
              </div>
              <textarea
                className="input min-h-24"
                placeholder="What did you like? Did it run well on your machine?"
                value={form.body}
                maxLength={2000}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                aria-label="Review text"
              />
              <div className="flex gap-3">
                <button className="btn-primary" disabled={saving}>{mine ? 'Update review' : 'Post review'}</button>
                <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </form>
          )}

          {loading ? <Spinner label="Loading reviews" /> : (
            <ul className="mt-6">
              {reviews.length === 0 && <li className="log py-4 text-ink-faint">No reviews on disk</li>}
              {reviews.map((r) => (
                <li key={r.id} className="flex gap-4 border-b border-dotted border-line py-4">
                  <Avatar user={r.author} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <Link to={`/u/${r.author.username}`} className="text-body-sm font-semibold text-ink hover:text-channel">{r.author.displayName}</Link>
                      <StarRating value={r.rating} size={10} />
                      <span className="micro text-ink-faint">{formatDate(r.updatedAt)}</span>
                    </div>
                    {r.body && <p className="mt-2 text-body-sm text-ink-muted">{r.body}</p>}
                  </div>
                  {(isAdmin || r.author.id === user?.id) && (
                    <ConfirmButton className="btn-ghost btn-sm" confirmLabel="Delete?" onConfirm={() => remove(r.id)}>
                      <Trash2 size={14} /><span className="sr-only">Delete review</span>
                    </ConfirmButton>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
