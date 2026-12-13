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
    <li className="flex gap-3 py-4">
      <Avatar user={comment.author} size={32} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <Link to={`/u/${comment.author.username}`} className="font-semibold hover:text-lilac-200">{comment.author.displayName}</Link>
          {comment.author.role === 'admin' && <span className="text-xs text-lilac-300">Core team</span>}
          <span className="text-xs text-paper-faint">{formatDate(comment.createdAt)}{comment.updatedAt !== comment.createdAt && ' (edited)'}</span>
        </div>
        {editing ? (
          <div className="mt-2 space-y-2">
            <textarea className="input min-h-20" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Edit comment" />
            <div className="flex gap-2">
              <button className="btn-primary py-1.5" onClick={save} disabled={!body.trim()}>Save</button>
              <button className="btn-ghost py-1.5" onClick={() => { setEditing(false); setBody(comment.body); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-line text-paper-muted">{comment.body}</p>
        )}
        {!editing && (mine || isAdmin) && (
          <div className="mt-1 flex gap-3 text-xs">
            {mine && <button className="text-paper-faint hover:text-paper" onClick={() => setEditing(true)}>Edit</button>}
            <ConfirmButton className="text-paper-faint hover:text-coral" confirmLabel="Confirm delete" onConfirm={remove}>Delete</ConfirmButton>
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
      <h2 id="comments-heading" className="text-2xl font-bold">Discussion {comments && <span className="text-paper-faint">({comments.length})</span>}</h2>
      {user ? (
        <form onSubmit={post} className="mt-4 space-y-2">
          <textarea className="input min-h-20" placeholder="Ask a question or share a tip" value={body} maxLength={2000}
            onChange={(e) => setBody(e.target.value)} aria-label="Comment" />
          <button className="btn-primary" disabled={posting || !body.trim()}>Post comment</button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-paper-muted"><Link to="/login" className="link">Sign in</Link> to join the discussion.</p>
      )}
      {loading ? <Spinner /> : (
        <ul className="mt-4 divide-y divide-ink-700">
          {comments.map((c) => <CommentItem key={c.id} comment={c} onChanged={reload} />)}
        </ul>
      )}
    </section>
  );
}
