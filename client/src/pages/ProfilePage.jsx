import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GitBranch, Pencil } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import GameCard from '../components/games/GameCard';
import TutorialCard from '../components/tutorials/TutorialCard';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Field from '../components/ui/Field';
import Tabs from '../components/ui/Tabs';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { userService } from '../services/userService';
import { formatDate, formatNumber } from '../utils/format';

function EditProfile({ user, onSaved, onCancel }) {
  const toast = useToast();
  const [form, setForm] = useState({ displayName: user.displayName, bio: user.bio || '', githubUrl: user.githubUrl || '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { user: saved } = await userService.updateMe(form);
      toast('Profile saved');
      onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} className="panel mt-6 max-w-xl space-y-5 p-5">
      <Field label="Display name" htmlFor="p-name">
        <input id="p-name" className="input" maxLength={80} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
      </Field>
      <Field label="Bio" htmlFor="p-bio" hint="What do you build? Up to 1000 characters.">
        <textarea id="p-bio" className="input min-h-24" maxLength={1000} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      </Field>
      <Field label="GitHub profile" htmlFor="p-gh">
        <input id="p-gh" type="url" className="input" placeholder="https://github.com/you" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
      </Field>
      {error && <p className="text-[12px] font-medium leading-4 text-signal" role="alert">ERR · {error}</p>}
      <div className="flex gap-3">
        <button className="btn-primary" disabled={saving}>Save profile</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const { username } = useParams();
  const { user: me, setUser } = useAuth();
  const { data, loading, error, setData } = useAsync(() => userService.profile(username), [username]);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState('games');

  if (loading && !data) return <div className="mx-auto max-w-container px-4 sm:px-6"><Spinner label="Loading profile" /></div>;
  if (error) return <div className="mx-auto max-w-container px-4 py-16 sm:px-6"><ErrorState error={error} /></div>;

  const { user, games, tutorials, stats } = data;
  const isSelf = me?.id === user.id;

  return (
    <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-8 border-b border-line-strong pb-8 sm:flex-row sm:items-start">
        <Avatar user={user} size={96} />
        <div className="min-w-0 flex-1">
          <p className="label mb-3 flex items-center gap-2"><span className="h-2 w-2 bg-channel" aria-hidden="true" /> {user.role === 'admin' ? 'Core maintainer' : 'Developer'}</p>
          <h1 className="text-headline-md sm:text-headline-lg">{user.displayName}</h1>
          <p className="micro mt-3 text-ink-faint">@{user.username} · joined {formatDate(user.createdAt)}</p>
          {user.bio && <p className="mt-4 max-w-prose whitespace-pre-line text-ink-muted">{user.bio}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            {user.githubUrl && (
              <a href={user.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary normal-case tracking-normal">
                <GitBranch size={14} /> {user.githubUrl.replace(/^https?:\/\/(www\.)?github\.com\//, 'github.com/')}
              </a>
            )}
            {isSelf && !editing && <button className="btn-ghost" onClick={() => setEditing(true)}><Pencil size={14} /> Edit profile</button>}
          </div>
          {editing && (
            <EditProfile
              user={user}
              onCancel={() => setEditing(false)}
              onSaved={(saved) => {
                setData((d) => ({ ...d, user: saved }));
                setUser(saved);
                setEditing(false);
              }}
            />
          )}
        </div>
        <dl className="grid shrink-0 grid-cols-2 gap-px border border-line-strong bg-line-strong">
          {[['Games', stats.games], ['Tutorials', stats.tutorials], ['Downloads', stats.downloads], ['Tutorial views', stats.tutorialViews]].map(([label, n]) => (
            <div key={label} className="flex min-w-[140px] flex-col-reverse bg-surface px-4 py-3">
              <dt className="micro mt-2 text-ink-faint">{label}</dt>
              <dd className="pixel text-px-md text-ink">{formatNumber(n)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-8">
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: 'games', label: 'Games', count: games.length },
          { value: 'tutorials', label: 'Tutorials', count: tutorials.length }
        ]} />
        <div className="mt-6">
          {tab === 'games' && (games.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((g) => <GameCard key={g.id} game={g} showStatus={isSelf || me?.role === 'admin'} />)}
            </div>
          ) : (
            <EmptyState title="No games yet" action={isSelf && <Link to="/games/new" className="btn-primary">Submit your first game</Link>}>
              {isSelf ? 'Share something you built with Soul-Mate.' : `${user.displayName} hasn't published a game yet.`}
            </EmptyState>
          ))}
          {tab === 'tutorials' && (tutorials.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tutorials.map((t) => <TutorialCard key={t.id} tutorial={t} />)}
            </div>
          ) : (
            <EmptyState title="No tutorials yet" action={isSelf && <Link to="/tutorials/new" className="btn-primary">Write a tutorial</Link>}>
              {isSelf ? 'Teach others something you figured out.' : `${user.displayName} hasn't written a tutorial yet.`}
            </EmptyState>
          ))}
        </div>
      </div>
    </div>
  );
}
