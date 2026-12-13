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

function Distribution({ reviews }) {
  const counts = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length }));
  const max = Math.max(1, ...counts.map((x) => x.c));
  return (
    <div className="space-y-1.5">
      {counts.map(({ n, c }) => (
        <div key={n} className="flex items-center gap-2 text-xs text-paper-muted">
          <span className="w-3">{n}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-700">
            <div className="h-full rounded-full bg-amber-400" style={{ width: `${(c / max) * 100}%` }} />
          </div>
          <span className="w-5 text-right">{c}</span>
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
    if (!form.rating) return toast('Pick a star rating first', 'error');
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
    <section aria-labelledby="reviews-heading" className="mt-12">
      <h2 id="reviews-heading" className="text-2xl font-bold">Reviews</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-[220px_1fr]">
        <div>
          <p className="font-display text-5xl font-extrabold text-amber-400">{game.reviewCount ? game.rating.toFixed(1) : '–'}</p>
          <StarRating value={game.rating} />
          <p className="mt-1 text-sm text-paper-muted">{game.reviewCount} review{game.reviewCount === 1 ? '' : 's'}</p>
          {reviews && reviews.length > 0 && <div className="mt-4"><Distribution reviews={reviews} /></div>}
        </div>

        <div>
          {!user && (
            <p className="panel p-4 text-sm text-paper-muted">
              <Link to="/login" className="link">Sign in</Link> to rate this game and write a review.
            </p>
          )}
          {user && !isAuthor && !form && (
            <button className="btn-secondary" onClick={startEditing}>{mine ? 'Edit your review' : 'Write a review'}</button>
          )}
          {form && (
            <form onSubmit={save} className="panel space-y-3 p-4">
              <StarRating value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
              <textarea
                className="input min-h-24"
                placeholder="What did you like? Did it run well on your machine?"
                value={form.body}
                maxLength={2000}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                aria-label="Review text"
              />
              <div className="flex gap-2">
                <button className="btn-primary" disabled={saving}>{mine ? 'Update review' : 'Post review'}</button>
                <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </form>
          )}

          {loading ? <Spinner /> : (
            <ul className="mt-6 divide-y divide-ink-700">
              {reviews.length === 0 && <li className="py-4 text-paper-muted">No reviews yet.</li>}
              {reviews.map((r) => (
                <li key={r.id} className="flex gap-3 py-4">
                  <Avatar user={r.author} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Link to={`/u/${r.author.username}`} className="font-semibold hover:text-lilac-200">{r.author.displayName}</Link>
                      <StarRating value={r.rating} size={13} />
                      <span className="text-xs text-paper-faint">{formatDate(r.updatedAt)}</span>
                    </div>
                    {r.body && <p className="mt-1 text-paper-muted">{r.body}</p>}
                  </div>
                  {(isAdmin || r.author.id === user?.id) && (
                    <ConfirmButton className="btn-ghost px-2 text-xs" confirmLabel="Delete?" onConfirm={() => remove(r.id)}>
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
