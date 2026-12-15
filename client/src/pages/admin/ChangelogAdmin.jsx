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
    <section className="panel">
      <div className="panel-head"><h2 className="label mb-0">GitHub sync</h2><span className="micro text-ink-faint">{data?.repo ? 'Connected' : 'Not set'}</span></div>
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div>
          {loading && !data ? <p className="log text-ink-faint">Loading<span className="spin" /></p> : data.repo ? (
            <ul className="space-y-1 text-body-sm text-ink-muted">
              <li>Repository <a className="link" href={`https://github.com/${data.repo}`} target="_blank" rel="noopener noreferrer">{data.repo}</a></li>
              <li>Reads {data.mode === 'auto' ? 'releases (commits if there are no releases yet)' : data.mode}</li>
              <li>{data.intervalMinutes > 0 ? `Checks automatically every ${data.intervalMinutes} minutes` : 'Automatic checks are off'}</li>
              <li>{data.webhookEnabled ? 'Webhook on: new releases appear within seconds' : 'Webhook off (set GITHUB_WEBHOOK_SECRET to turn it on)'}</li>
            </ul>
          ) : (
            <p className="log text-hazard">No repository set · add GITHUB_REPO=owner/name to the server environment</p>
          )}
        </div>
        <button className="btn-primary" disabled={syncing || !data?.repo} onClick={sync}>
          <RefreshCw size={16} /> {syncing ? <>Syncing<span className="spin" /></> : 'Sync now'}
        </button>
      </div>
      {data?.runs?.length > 0 && (
        <div className="border-t border-line-strong px-5 py-4">
          <p className="label text-ink-faint">Recent syncs</p>
          <ol className="log space-y-1 text-ink-muted">
            {data.runs.slice(0, 5).map((r) => (
              <li key={r.id} className="flex flex-wrap gap-x-3">
                <span className={`w-10 ${r.status === 'success' ? 'text-channel' : 'text-signal'}`}>{r.status === 'success' ? 'OK' : 'Fail'}</span>
                <span className="tabular-nums">{new Date(r.createdAt).toLocaleString('en-GB')}</span>
                <span className="text-ink-faint">{r.trigger}</span>
                <span>{r.status === 'success' ? `${r.added} new · ${r.updated} updated` : r.message}</span>
              </li>
            ))}
          </ol>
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
        <form onSubmit={save} className="panel">
          <div className="panel-head"><h2 className="label mb-0">{form.id ? 'Edit entry' : 'Write a release note'}</h2></div>
          <div className="space-y-5 p-5">
          <div className="grid gap-4 md:grid-cols-[1fr_2fr_1fr]">
            <Field label="Version" htmlFor="cl-v"><input id="cl-v" className="input" placeholder="v0.5.0" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} /></Field>
            <Field label="Title" htmlFor="cl-t"><input id="cl-t" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Release date" htmlFor="cl-d"><input id="cl-d" type="date" className="input" value={form.releaseDate || ''} onChange={(e) => setForm({ ...form, releaseDate: e.target.value })} /></Field>
          </div>
          <MarkdownEditor value={form.body} onChange={(body) => setForm({ ...form, body })} />
          <label className="flex items-center gap-3 text-body-sm text-ink-muted">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Show on the public changelog
          </label>
          <div className="flex gap-3">
            <button className="btn-primary" disabled={saving || !form.version || !form.title}>{form.id ? 'Save changes' : 'Publish'}</button>
            <button type="button" className="btn-ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
          </div>
        </form>
      ) : (
        <button className="btn-secondary" onClick={() => setForm(EMPTY)}>Write a release note by hand</button>
      )}

      {loading && !data ? <Spinner label="Loading changelog" /> : (
        <ul className="border border-line-strong">
          {data.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 border-b border-dotted border-line px-4 py-3 last:border-b-0 hover:bg-raised">
              <span className={`pixel w-24 shrink-0 truncate text-px-sm ${e.isPublished ? 'text-ink' : 'text-ink-faint'}`}>{e.version}</span>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-body-sm font-semibold ${e.isPublished ? 'text-ink' : 'text-ink-faint line-through'}`}>{e.title}</p>
                <p className="micro mt-1 text-ink-faint">
                  {formatDate(e.releaseDate)} · {e.source === 'manual' ? 'written by hand' : e.source.replace('github-', 'GitHub ')}
                  {!e.isPublished && <span className="text-hazard"> · hidden</span>}
                </p>
              </div>
              <div className="flex gap-1">
                {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm btn-icon" aria-label="Open on GitHub"><ExternalLink size={14} /></a>}
                <button className="btn-ghost btn-sm btn-icon" onClick={() => togglePublished(e)} aria-label={e.isPublished ? 'Hide' : 'Show'} title={e.isPublished ? 'Hide' : 'Show'}>
                  {e.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button className="btn-ghost btn-sm btn-icon" onClick={() => setForm({ ...e })} aria-label="Edit"><Pencil size={14} /></button>
                <ConfirmButton className="btn-ghost btn-sm text-signal" confirmLabel="Delete?" onConfirm={() => remove(e.id)}>
                  <Trash2 size={14} /><span className="sr-only">Delete</span>
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
