import { useState } from 'react';
import { RefreshCw, Pencil, Trash2, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { changelogService } from '../../services/changelogService';
import Field from '../../components/ui/Field';
import Spinner from '../../components/ui/Spinner';
import ConfirmButton from '../../components/ui/ConfirmButton';
import MarkdownEditor from '../../components/tutorials/MarkdownEditor';
import { formatDate } from '../../utils/format';

const EMPTY = { version: '', title: '', body: '', releaseDate: '', isPublished: true };

function SyncPanel({ onSynced }) {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => changelogService.syncStatus(), []);
  const [syncing, setSyncing] = useState(false);

  const sync = async () => {
    setSyncing(true);
    try {
      const r = await changelogService.sync();
      toast(r.added || r.updated ? `Synced: ${r.added} new, ${r.updated} updated` : 'Already up to date');
      onSynced?.();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSyncing(false);
      reload();
    }
  };

  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">GitHub sync</h2>
          {loading && !data ? <p className="text-sm text-paper-muted">Loading…</p> : data.repo ? (
            <ul className="mt-1 space-y-0.5 text-sm text-paper-muted">
              <li>Repository <a className="link font-mono" href={`https://github.com/${data.repo}`} target="_blank" rel="noopener noreferrer">{data.repo}</a></li>
              <li>Reads {data.mode === 'auto' ? 'releases (commits if there are no releases yet)' : data.mode}</li>
              <li>{data.intervalMinutes > 0 ? `Checks automatically every ${data.intervalMinutes} minutes` : 'Automatic checks are off'}</li>
              <li>{data.webhookEnabled ? 'Webhook on: new releases appear within seconds' : 'Webhook off (set GITHUB_WEBHOOK_SECRET to turn it on)'}</li>
            </ul>
          ) : (
            <p className="mt-1 text-sm text-amber-400">No repository set. Add GITHUB_REPO=owner/name to the server environment.</p>
          )}
        </div>
        <button className="btn-primary" disabled={syncing || !data?.repo} onClick={sync}>
          <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Syncing…' : 'Sync now'}
        </button>
      </div>
      {data?.runs?.length > 0 && (
        <div className="mt-4 border-t border-ink-700 pt-3">
          <p className="mb-2 text-xs text-paper-faint">Recent syncs</p>
          <ul className="space-y-1 text-sm">
            {data.runs.slice(0, 5).map((r) => (
              <li key={r.id} className="flex flex-wrap gap-x-3 text-paper-muted">
                <span className={r.status === 'success' ? 'text-mint' : 'text-coral'}>{r.status === 'success' ? 'OK' : 'Failed'}</span>
                <span>{new Date(r.createdAt).toLocaleString('en-GB')}</span>
                <span className="text-paper-faint">{r.trigger}</span>
                <span>{r.status === 'success' ? `${r.added} new, ${r.updated} updated` : r.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function ChangelogAdmin() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => changelogService.list(true), []);
  const [form, setForm] = useState(null); // null | { ...entry, id? }
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { version: form.version, title: form.title, body: form.body, isPublished: form.isPublished, ...(form.releaseDate ? { releaseDate: form.releaseDate } : {}) };
      if (form.id) await changelogService.update(form.id, payload);
      else await changelogService.create(payload);
      toast(form.id ? 'Entry updated' : 'Release note published');
      setForm(null);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (entry) => {
    try {
      await changelogService.update(entry.id, { version: entry.version, title: entry.title, body: entry.body, releaseDate: entry.releaseDate, isPublished: !entry.isPublished });
      toast(entry.isPublished ? 'Hidden from the public changelog' : 'Shown on the public changelog');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const remove = async (id) => {
    try {
      await changelogService.remove(id);
      toast('Entry deleted');
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <SyncPanel onSynced={reload} />

      {form ? (
        <form onSubmit={save} className="panel space-y-4 p-5">
          <h2 className="text-lg font-bold">{form.id ? 'Edit entry' : 'Write a release note'}</h2>
          <div className="grid gap-4 md:grid-cols-[1fr_2fr_1fr]">
            <Field label="Version" htmlFor="cl-v"><input id="cl-v" className="input font-mono" placeholder="v0.5.0" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} /></Field>
            <Field label="Title" htmlFor="cl-t"><input id="cl-t" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Release date" htmlFor="cl-d"><input id="cl-d" type="date" className="input" value={form.releaseDate || ''} onChange={(e) => setForm({ ...form, releaseDate: e.target.value })} /></Field>
          </div>
          <MarkdownEditor value={form.body} onChange={(body) => setForm({ ...form, body })} />
          <label className="flex items-center gap-2 text-sm text-paper-muted">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Show on the public changelog
          </label>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={saving || !form.version || !form.title}>{form.id ? 'Save changes' : 'Publish'}</button>
            <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button className="btn-secondary" onClick={() => setForm(EMPTY)}>Write a release note by hand</button>
      )}

      {loading && !data ? <Spinner /> : (
        <ul className="divide-y divide-ink-700 rounded-xl border border-ink-700">
          {data.map((e) => (
            <li key={e.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${e.isPublished ? '' : 'opacity-60'}`}>
              <span className="w-24 shrink-0 truncate font-mono text-sm text-amber-400">{e.version}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{e.title}</p>
                <p className="text-xs text-paper-faint">
                  {formatDate(e.releaseDate)}, {e.source === 'manual' ? 'written by hand' : e.source.replace('github-', 'GitHub ')}
                  {!e.isPublished && ', hidden'}
                </p>
              </div>
              <div className="flex gap-1">
                {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="btn-ghost px-2" aria-label="Open on GitHub"><ExternalLink size={15} /></a>}
                <button className="btn-ghost px-2" onClick={() => togglePublished(e)} aria-label={e.isPublished ? 'Hide' : 'Show'} title={e.isPublished ? 'Hide' : 'Show'}>
                  {e.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button className="btn-ghost px-2" onClick={() => setForm({ ...e })} aria-label="Edit"><Pencil size={15} /></button>
                <ConfirmButton className="btn-ghost px-2 text-coral" confirmLabel="Delete?" onConfirm={() => remove(e.id)}>
                  <Trash2 size={15} /><span className="sr-only">Delete</span>
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
