import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Clock, Eye, Pencil, Trash2 } from 'lucide-react';
import Markdown from '../components/ui/Markdown';
import ModuleTag from '../components/ui/ModuleTag';
import Spinner from '../components/ui/Spinner';
import ErrorState from '../components/ui/ErrorState';
import ConfirmButton from '../components/ui/ConfirmButton';
import CommentSection from '../components/tutorials/CommentSection';
import Avatar from '../components/ui/Avatar';
import { DifficultyBadge } from '../components/ui/Badges';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { tutorialService } from '../services/tutorialService';
import { formatDate, formatNumber, splitSteps } from '../utils/format';

export default function TutorialDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: t, loading, error, setData } = useAsync(() => tutorialService.get(id), [id]);
  const [step, setStep] = useState(0); // 0 = intro, 1..n = steps
  const [showAll, setShowAll] = useState(false);
  const { intro, steps } = useMemo(() => splitSteps(t?.content || ''), [t?.content]);
  const articleRef = useRef(null);

  // When the reader moves to another step, bring the top of the step into view
  useEffect(() => {
    const el = articleRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ block: 'start' });
    }
  }, [step, showAll]);

  if (loading && !t) return <div className="mx-auto max-w-6xl px-6"><Spinner /></div>;
  if (error) return <div className="mx-auto max-w-6xl px-6 py-16"><ErrorState error={error} /></div>;

  const requireUser = () => {
    if (user) return true;
    navigate('/login', { state: { from: `/tutorials/${id}` } });
    return false;
  };

  const toggle = async (field, call, onMsg, offMsg) => {
    if (!requireUser()) return;
    const on = !t[field];
    setData((d) => ({ ...d, [field]: on, ...(field === 'isCompleted' ? { completionCount: d.completionCount + (on ? 1 : -1) } : {}) }));
    try {
      await call(t.id, on);
      toast(on ? onMsg : offMsg);
    } catch (e) {
      setData((d) => ({ ...d, [field]: !on }));
      toast(e.message, 'error');
    }
  };

  const remove = async () => {
    try {
      await tutorialService.remove(t.id);
      toast('Tutorial deleted');
      navigate('/tutorials');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const canEdit = user && (isAdmin || user.id === t.author.id);
  const total = steps.length;
  const overview = intro || `This guide has ${total} steps:\n\n${steps.map((s, i) => `${i + 1}. ${s.title}`).join('\n')}`;
  const sections = [{ title: 'Overview', body: overview }, ...steps];
  const current = sections[step];
  const isLast = step === total;

  const completeButton = (
    <button
      onClick={() => toggle('isCompleted', tutorialService.setCompleted, 'Marked as complete', 'Marked as not complete')}
      className={t.isCompleted ? 'btn border border-mint/40 text-mint' : 'btn-primary'}
    >
      <CheckCircle2 size={16} /> {t.isCompleted ? 'Completed' : 'Mark as complete'}
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link to="/tutorials" className="text-sm text-paper-muted hover:text-paper">Tutorials</Link>

      <header className="mt-4 border-b border-ink-700 pb-8">
        <div className="flex flex-wrap items-center gap-3 text-sm text-paper-muted">
          <DifficultyBadge difficulty={t.difficulty} />
          <span className="inline-flex items-center gap-1"><Clock size={14} /> {t.estimatedMinutes} min</span>
          <span className="inline-flex items-center gap-1"><Eye size={14} /> {formatNumber(t.viewCount)} views</span>
          <span className="inline-flex items-center gap-1"><CheckCircle2 size={14} /> {formatNumber(t.completionCount)} finished</span>
        </div>
        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold sm:text-5xl">{t.title}</h1>
        {t.summary && <p className="mt-3 max-w-2xl text-lg text-paper-muted">{t.summary}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Link to={`/u/${t.author.username}`} className="flex items-center gap-2 hover:text-lilac-200">
            <Avatar user={t.author} size={28} /> <span className="text-sm">{t.author.displayName}</span>
          </Link>
          <span className="text-sm text-paper-faint">Updated {formatDate(t.updatedAt)}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              onClick={() => toggle('isBookmarked', tutorialService.setBookmark, 'Bookmarked', 'Bookmark removed')}
              aria-pressed={t.isBookmarked}
              className={`btn border ${t.isBookmarked ? 'border-lilac-400/50 text-lilac-300' : 'border-ink-600 text-paper-muted hover:text-paper'}`}
            >
              <Bookmark size={16} className={t.isBookmarked ? 'fill-lilac-400' : ''} /> {t.isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            {canEdit && (
              <>
                <Link to={`/tutorials/${t.id}/edit`} className="btn-secondary"><Pencil size={15} /> Edit</Link>
                <ConfirmButton className="btn-danger" confirmLabel="Delete for good?" onConfirm={remove}><Trash2 size={15} /> Delete</ConfirmButton>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        {/* Step list: this content is a real sequence, so steps are numbered */}
        <nav aria-label="Steps" className="lg:sticky lg:top-24 lg:self-start">
          <ol className="space-y-1">
            {sections.map((s, i) => (
              <li key={i}>
                <button
                  onClick={() => { setShowAll(false); setStep(i); }}
                  aria-current={!showAll && step === i ? 'step' : undefined}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                    !showAll && step === i ? 'bg-ink-800 text-paper' : 'text-paper-muted hover:text-paper'
                  }`}
                >
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    i < step || t.isCompleted ? 'bg-mint/20 text-mint' : step === i && !showAll ? 'bg-lilac-400 text-ink-950' : 'bg-ink-700 text-paper-muted'}`}>
                    {i === 0 ? '' : i}
                  </span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
          <button onClick={() => setShowAll((v) => !v)} className="mt-3 px-3 text-xs text-paper-faint hover:text-paper">
            {showAll ? 'Show one step at a time' : 'Show all steps on one page'}
          </button>
          {t.modules.length > 0 && (
            <div className="mt-6 px-3">
              <p className="mb-2 text-xs text-paper-faint">Modules covered</p>
              <div className="flex flex-wrap gap-1.5">{t.modules.map((m) => <ModuleTag key={m} slug={m} />)}</div>
            </div>
          )}
        </nav>

        <article ref={articleRef} className="min-w-0 scroll-mt-24">
          {showAll ? (
            <>
              {intro && <Markdown>{intro}</Markdown>}
              {steps.map((s, i) => (
                <section key={i} className="mt-10">
                  <h2 className="text-2xl font-bold"><span className="text-lilac-400/70">{i + 1}.</span> {s.title}</h2>
                  <Markdown className="mt-3">{s.body}</Markdown>
                </section>
              ))}
              <div className="mt-10">{completeButton}</div>
            </>
          ) : (
            <>
              {total > 0 && (
                <div className="mb-6">
                  <div className="flex justify-between text-xs text-paper-faint">
                    <span>{step === 0 ? 'Overview' : `Step ${step} of ${total}`}</span>
                    <span>{Math.round((step / total) * 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
                    <div className="h-full rounded-full bg-lilac-400 transition-[width] duration-300" style={{ width: `${(step / total) * 100}%` }} />
                  </div>
                </div>
              )}
              {step > 0 && <h2 className="text-2xl font-bold">{current.title}</h2>}
              <Markdown className={step > 0 ? 'mt-3' : ''}>{current.body || '_Nothing here yet._'}</Markdown>
              <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-ink-700 pt-6">
                {step > 0 && (
                  <button className="btn-secondary" onClick={() => setStep(step - 1)}><ChevronLeft size={16} /> Previous</button>
                )}
                {!isLast && (
                  <button className="btn-primary ml-auto" onClick={() => setStep(step + 1)}>
                    {step === 0 ? 'Start step 1' : `Next: ${sections[step + 1].title}`} <ChevronRight size={16} />
                  </button>
                )}
                {isLast && <div className="ml-auto">{completeButton}</div>}
              </div>
            </>
          )}

          <CommentSection tutorialId={t.id} />
        </article>
      </div>
    </div>
  );
}
