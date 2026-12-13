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
    <form onSubmit={submit} className="panel mt-6 max-w-xl space-y-4 p-5">
      <Field label="Display name" htmlFor="p-name">
        <input id="p-name" className="input" maxLength={80} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
      </Field>
      <Field label="Bio" htmlFor="p-bio" hint="What do you build? Up to 1000 characters.">
        <textarea id="p-bio" className="input min-h-24" maxLength={1000} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      </Field>
      <Field label="GitHub profile" htmlFor="p-gh">
        <input id="p-gh" type="url" className="input" placeholder="https://github.com/you" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
      </Field>
      {error && <p className="text-sm text-coral">{error}</p>}
      <div className="flex gap-2">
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

  if (loading && !data) return <div className="mx-auto max-w-6xl px-6"><Spinner /></div>;
  if (error) return <div className="mx-auto max-w-6xl px-6 py-16"><ErrorState error={error} /></div>;

  const { user, games, tutorials, stats } = data;
  const isSelf = me?.id === user.id;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-6 border-b border-ink-700 pb-8 sm:flex-row sm:items-start">
        <Avatar user={user} size={88} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold sm:text-4xl">{user.displayName}</h1>
            {user.role === 'admin' && <span className="rounded-full border border-lilac-400/40 px-2 py-0.5 text-xs text-lilac-300">Core maintainer</span>}
          </div>
          <p className="mt-1 text-paper-faint">@{user.username}, joined {formatDate(user.createdAt)}</p>
          {user.bio && <p className="mt-3 max-w-2xl whitespace-pre-line text-paper-muted">{user.bio}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            {user.githubUrl && (
              <a href={user.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                <GitBranch size={15} /> {user.githubUrl.replace(/^https?:\/\/(www\.)?github\.com\//, 'github.com/')}
              </a>
            )}
            {isSelf && !editing && <button className="btn-ghost" onClick={() => setEditing(true)}><Pencil size={15} /> Edit profile</button>}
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
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:text-right">
          {[['Games', stats.games], ['Tutorials', stats.tutorials], ['Downloads', stats.downloads], ['Tutorial views', stats.tutorialViews]].map(([label, n]) => (
            <div key={label}>
              <dd className="font-display text-2xl font-bold text-amber-400">{formatNumber(n)}</dd>
              <dt className="text-paper-faint">{label}</dt>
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
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((g) => <GameCard key={g.id} game={g} showStatus={isSelf || me?.role === 'admin'} />)}
            </div>
          ) : (
            <EmptyState title="No games yet" action={isSelf && <Link to="/games/new" className="btn-primary">Submit your first game</Link>}>
              {isSelf ? 'Share something you built with Soul-Mate.' : `${user.displayName} hasn't published a game yet.`}
            </EmptyState>
          ))}
          {tab === 'tutorials' && (tutorials.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
