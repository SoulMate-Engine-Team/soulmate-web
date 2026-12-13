import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/layout/PageHeader';
import Field from '../components/ui/Field';
import ImageUpload from '../components/games/ImageUpload';
import ModulePicker from '../components/games/ModulePicker';
import MarkdownEditor from '../components/tutorials/MarkdownEditor';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { gameService } from '../services/gameService';

const EMPTY = {
  title: '',
  tagline: '',
  description: '## About\n\n\n## Controls\n\n\n## What it shows\n',
  coverImageId: null,
  coverPreview: null,
  coverImageUrl: '',
  githubUrl: '',
  windowsUrl: '',
  linuxUrl: '',
  videoUrl: '',
  version: '1.0.0',
  modules: ['EngineCore'],
  isOfficial: false
};

export default function GameFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    gameService
      .get(id)
      .then((g) =>
        setForm({
          ...EMPTY,
          ...Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v ?? ''])),
          coverImageId: g.coverImageId,
          coverPreview: g.coverImageId ? g.coverUrl : null
        })
      )
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    const payload = {
      title: form.title,
      tagline: form.tagline,
      description: form.description,
      coverImageId: form.coverImageId || null,
      coverImageUrl: form.coverImageId ? '' : form.coverImageUrl,
      githubUrl: form.githubUrl,
      windowsUrl: form.windowsUrl,
      linuxUrl: form.linuxUrl,
      videoUrl: form.videoUrl,
      version: form.version,
      modules: form.modules,
      ...(isAdmin ? { isOfficial: Boolean(form.isOfficial) } : {})
    };
    setSaving(true);
    try {
      const saved = editing ? await gameService.update(id, payload) : await gameService.create(payload);
      toast(editing ? 'Changes saved' : saved.status === 'pending' ? 'Submitted for review' : 'Game published');
      navigate(`/games/${saved.id}`);
    } catch (err) {
      const fieldErrors = Object.fromEntries((err.details || []).map((d) => [d.field, d.message]));
      setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: err.message });
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-4xl px-6"><Spinner /></div>;
  if (loadError) return <div className="mx-auto max-w-4xl px-6 py-16"><ErrorState error={loadError} /></div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <PageHeader title={editing ? `Edit ${form.title || 'game'}` : 'Submit a game'}>
        {editing
          ? 'Changes go live straight away.'
          : isAdmin
            ? 'As a core maintainer, your game is published immediately.'
            : 'A core maintainer reviews every submission before it appears in the showcase. You can see it on your profile in the meantime.'}
      </PageHeader>

      <form onSubmit={submit} className="mt-8 space-y-10" noValidate>
        <section className="grid gap-6 md:grid-cols-2">
          <div className="space-y-5">
            <Field label="Title" htmlFor="title" error={errors.title}>
              <input id="title" className="input" required maxLength={100} value={form.title} onChange={set('title')} />
            </Field>
            <Field label="Tagline" htmlFor="tagline" hint="One sentence shown on the game card." error={errors.tagline}>
              <input id="tagline" className="input" maxLength={160} value={form.tagline} onChange={set('tagline')} />
            </Field>
            <Field label="Version" htmlFor="version" error={errors.version}>
              <input id="version" className="input font-mono" value={form.version} onChange={set('version')} />
            </Field>
            {isAdmin && (
              <label className="flex items-center gap-2 text-sm text-paper-muted">
                <input type="checkbox" checked={Boolean(form.isOfficial)} onChange={(e) => setForm((f) => ({ ...f, isOfficial: e.target.checked }))} />
                Official core-team demo
              </label>
            )}
          </div>
          <Field label="Cover image" hint="A screenshot works best. Without one, the game gets a generated cover." error={errors.coverImageId}>
            <ImageUpload
              previewUrl={form.coverPreview}
              onUploaded={({ id: imageId, url }) => setForm((f) => ({ ...f, coverImageId: imageId, coverPreview: url }))}
              onClear={() => setForm((f) => ({ ...f, coverImageId: null, coverPreview: null }))}
            />
          </Field>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl font-bold">Links</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Windows build" htmlFor="windowsUrl" hint="Direct link to a .zip or .exe, e.g. a GitHub release asset." error={errors.windowsUrl}>
              <input id="windowsUrl" type="url" className="input" placeholder="https://" value={form.windowsUrl} onChange={set('windowsUrl')} />
            </Field>
            <Field label="Linux build" htmlFor="linuxUrl" hint="Direct link to a .tar.gz or AppImage." error={errors.linuxUrl}>
              <input id="linuxUrl" type="url" className="input" placeholder="https://" value={form.linuxUrl} onChange={set('linuxUrl')} />
            </Field>
            <Field label="Source code on GitHub" htmlFor="githubUrl" error={errors.githubUrl}>
              <input id="githubUrl" type="url" className="input" placeholder="https://github.com/…" value={form.githubUrl} onChange={set('githubUrl')} />
            </Field>
            <Field label="Gameplay video" htmlFor="videoUrl" hint="YouTube or Vimeo. Shown instead of the cover." error={errors.videoUrl}>
              <input id="videoUrl" type="url" className="input" placeholder="https://youtube.com/watch?v=…" value={form.videoUrl} onChange={set('videoUrl')} />
            </Field>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">Engine modules</h2>
          <p className="mb-3 mt-1 text-sm text-paper-muted">Tick every module the game references. Players filter the showcase by these.</p>
          <ModulePicker value={form.modules} onChange={set('modules')} />
          {errors.modules && <p className="mt-1 text-xs text-coral">{errors.modules}</p>}
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">Description</h2>
          <MarkdownEditor id="description" value={form.description} onChange={set('description')} />
        </section>

        {errors.form && <ErrorState error={{ message: errors.form }} />}
        <div className="flex gap-3 border-t border-ink-700 pt-6">
          <button className="btn-primary px-6" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : isAdmin ? 'Publish game' : 'Submit for review'}
          </button>
          <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
