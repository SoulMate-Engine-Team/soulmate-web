import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/layout/PageHeader';
import Field from '../components/ui/Field';
import ModulePicker from '../components/games/ModulePicker';
import MarkdownEditor from '../components/tutorials/MarkdownEditor';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import { useToast } from '../context/ToastContext';
import { tutorialService } from '../services/tutorialService';
import { DIFFICULTIES } from '../utils/format';

const TEMPLATE = `A sentence or two on what the reader will build and what they should know first.

## Set up the project
Describe the first step.

\`\`\`csharp
var engine = new EngineCore();
\`\`\`

## Next step
Each "## " heading becomes a step in the reader.
`;

const EMPTY = { title: '', summary: '', difficulty: 'beginner', estimatedMinutes: 15, modules: [], content: TEMPLATE };

export default function TutorialFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    tutorialService
      .get(id)
      .then((t) => setForm({ title: t.title, summary: t.summary, difficulty: t.difficulty, estimatedMinutes: t.estimatedMinutes, modules: t.modules, content: t.content }))
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }));
  const stepCount = (form.content.match(/^## /gm) || []).length;

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const saved = editing ? await tutorialService.update(id, form) : await tutorialService.create(form);
      toast(editing ? 'Tutorial updated' : 'Tutorial published');
      navigate(`/tutorials/${saved.id}`);
    } catch (err) {
      setErrors(Object.fromEntries((err.details || []).map((d) => [d.field, d.message])));
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-6xl px-6"><Spinner /></div>;
  if (loadError) return <div className="mx-auto max-w-6xl px-6 py-16"><ErrorState error={loadError} /></div>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader title={editing ? 'Edit tutorial' : 'Write a tutorial'}>
        Write in Markdown. Start each step with a <code className="font-mono text-lilac-200">##</code> heading and the reader turns it into a numbered step.
      </PageHeader>
      <form onSubmit={submit} className="mt-8 space-y-6" noValidate>
        <div className="grid gap-5 md:grid-cols-[2fr_1fr_1fr]">
          <Field label="Title" htmlFor="t-title" error={errors.title}>
            <input id="t-title" className="input" maxLength={140} value={form.title} onChange={set('title')} />
          </Field>
          <Field label="Difficulty" htmlFor="t-diff" error={errors.difficulty}>
            <select id="t-diff" className="input" value={form.difficulty} onChange={set('difficulty')}>
              {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
          </Field>
          <Field label="Minutes to finish" htmlFor="t-min" error={errors.estimatedMinutes}>
            <input id="t-min" type="number" min={1} max={600} className="input" value={form.estimatedMinutes} onChange={set('estimatedMinutes')} />
          </Field>
        </div>
        <Field label="Summary" htmlFor="t-summary" hint="Shown on the tutorial card. Up to 280 characters." error={errors.summary}>
          <input id="t-summary" className="input" maxLength={280} value={form.summary} onChange={set('summary')} />
        </Field>
        <div>
          <span className="label">Modules covered</span>
          <ModulePicker value={form.modules} onChange={set('modules')} />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="t-content" className="label mb-0">Content</label>
            <span className="text-xs text-paper-faint">{stepCount} step{stepCount === 1 ? '' : 's'}</span>
          </div>
          <MarkdownEditor id="t-content" value={form.content} onChange={set('content')} />
          {errors.content && <p className="mt-1 text-xs text-coral">{errors.content}</p>}
        </div>
        {Object.keys(errors).length === 0 ? null : <ErrorState error={{ message: 'Fix the highlighted fields and try again.' }} />}
        <div className="flex gap-3 border-t border-ink-700 pt-6">
          <button className="btn-primary px-6" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Publish tutorial'}</button>
          <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
