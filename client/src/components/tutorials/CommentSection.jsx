import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../ui/Avatar';
import ConfirmButton from '../ui/ConfirmButton';
import Spinner from '../ui/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tutorialService } from '../../services/tutorialService';
import { formatDate } from '../../utils/format';

const textBtn = 'micro font-semibold text-ink-faint hover:text-ink';

function CommentItem({ comment, onChanged }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(comment.body);

  const save = async () => {
    try {
      await tutorialService.editComment(comment.id, body);
      setEditing(false);
      toast('Comment updated');
      onChanged();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const remove = async () => {
    try {
      await tutorialService.deleteComment(comment.id);
      toast('Comment deleted');
      onChanged();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const mine = user?.id === comment.author.id;
  return (
    <li className="flex gap-4 border-b border-dotted border-line py-4">
      <Avatar user={comment.author} size={32} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link to={`/u/${comment.author.username}`} className="text-body-sm font-semibold text-ink hover:text-channel">{comment.author.displayName}</Link>
          {comment.author.role === 'admin' && <span className="tag-channel">Core team</span>}
          <span className="micro text-ink-faint">{formatDate(comment.createdAt)}{comment.updatedAt !== comment.createdAt && ' · edited'}</span>
        </div>
        {editing ? (
          <div className="mt-3 space-y-3">
            <textarea className="input min-h-20" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Edit comment" />
            <div className="flex gap-3">
              <button className="btn-primary btn-sm" onClick={save} disabled={!body.trim()}>Save</button>
              <button className="btn-ghost btn-sm" onClick={() => { setEditing(false); setBody(comment.body); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <p className="mt-2 whitespace-pre-line text-body-sm text-ink-muted">{comment.body}</p>
        )}
        {!editing && (mine || isAdmin) && (
          <div className="mt-2 flex gap-4">
            {mine && <button className={textBtn} onClick={() => setEditing(true)}>Edit</button>}
            <ConfirmButton className={textBtn} confirmLabel="Confirm delete" onConfirm={remove}>Delete</ConfirmButton>
          </div>
        )}
      </div>
    </li>
  );
}

export default function CommentSection({ tutorialId }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data: comments, loading, reload } = useAsync(() => tutorialService.comments(tutorialId), [tutorialId]);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);

  const post = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      await tutorialService.addComment(tutorialId, body);
      setBody('');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPosting(false);
    }
  };

  return (
    <section aria-labelledby="comments-heading" className="mt-16">
      <h2 id="comments-heading" className="headline flex items-baseline gap-3 border-b border-line-strong pb-4 text-headline-md">
        discussion {comments && <span className="micro font-medium text-ink-faint">{String(comments.length).padStart(2, '0')} comments</span>}
      </h2>
      {user ? (
        <form onSubmit={post} className="mt-6 space-y-3">
          <textarea className="input min-h-20" placeholder="Ask a question or share a tip" value={body} maxLength={2000}
            onChange={(e) => setBody(e.target.value)} aria-label="Comment" />
          <div className="flex items-center justify-between gap-3">
            <button className="btn-primary" disabled={posting || !body.trim()}>Post comment</button>
            <span className="micro tabular-nums text-ink-faint">{body.length}/2000</span>
          </div>
        </form>
      ) : (
        <p className="mt-6 border border-dashed border-line-strong p-4 text-body-sm text-ink-muted"><Link to="/login" className="link">Sign in</Link> to join the discussion.</p>
      )}
      {loading ? <Spinner label="Loading comments" /> : (
        <ul className="mt-4">
          {comments.length === 0 && <li className="log py-4 text-ink-faint">No comments yet · be the first</li>}
          {comments.map((c) => <CommentItem key={c.id} comment={c} onChanged={reload} />)}
        </ul>
      )}
    </section>
  );
}
