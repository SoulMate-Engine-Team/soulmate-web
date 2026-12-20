import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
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
import { useAchievements } from '../context/AchievementsContext';
import { tutorialService } from '../services/tutorialService';
import { formatDate, formatNumber, pad, splitSteps } from '../utils/format';

export default function TutorialDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const { unlock } = useAchievements();
  const navigate = useNavigate();
  const { data: t, loading, error, setData } = useAsync(() => tutorialService.get(id), [id]);
  const [step, setStep] = useState(0); // 0 = intro, 1..n = steps
  const [showAll, setShowAll] = useState(false);
  const { intro, steps } = useMemo(() => splitSteps(t?.content || ''), [t?.content]);

  if (loading && !t) return <div className="mx-auto max-w-container px-4 sm:px-6"><Spinner label="Loading tutorial" /></div>;
  if (error) return <div className="mx-auto max-w-container px-4 py-16 sm:px-6"><ErrorState error={error} /></div>;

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
      if (on && field === 'isCompleted') unlock('graduate');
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
      className={t.isCompleted ? 'btn-secondary text-channel' : 'btn-primary'}
      aria-pressed={t.isCompleted}
    >
      <CheckCircle2 size={16} /> {t.isCompleted ? 'Completed' : 'Mark as complete'}
    </button>
  );
  const pct = total ? Math.round((step / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-container px-4 py-10 sm:px-6">
      <Link to="/tutorials" className="btn-ghost -ml-3">&lt; All tutorials</Link>

      <header className="mt-4 border-b border-line-strong pb-8">
        <div className="micro flex flex-wrap items-center gap-x-4 gap-y-2 text-ink-faint">
          <DifficultyBadge difficulty={t.difficulty} />
          <span>{t.estimatedMinutes} min</span>
          <span>{formatNumber(t.viewCount)} views</span>
          <span>{formatNumber(t.completionCount)} finished</span>
          <span>{pad(total)} steps</span>
        </div>
        <h1 className="mt-4 max-w-[24ch] text-headline-md sm:text-headline-lg">{t.title}</h1>
        {t.summary && <p className="mt-4 max-w-prose text-ink-muted">{t.summary}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link to={`/u/${t.author.username}`} className="flex items-center gap-3 text-body-sm font-semibold text-ink hover:text-channel">
            <Avatar user={t.author} size={28} /> {t.author.displayName}
          </Link>
          <span className="micro text-ink-faint">Updated {formatDate(t.updatedAt)}</span>
          <div className="ml-auto flex flex-wrap gap-3">
            <button
              onClick={() => toggle('isBookmarked', tutorialService.setBookmark, 'Bookmarked', 'Bookmark removed')}
              aria-pressed={t.isBookmarked}
              className={`btn-secondary ${t.isBookmarked ? 'text-channel' : ''}`}
            >
              <Bookmark size={16} className={t.isBookmarked ? 'fill-channel' : ''} /> {t.isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            {canEdit && (
              <>
                <Link to={`/tutorials/${t.id}/edit`} className="btn-secondary"><Pencil size={14} /> Edit</Link>
                <ConfirmButton className="btn-danger" confirmLabel="Delete for good?" onConfirm={remove}><Trash2 size={14} /> Delete</ConfirmButton>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr]">
        {/* Step list: this content is a real sequence, so steps are numbered */}
        <nav aria-label="Steps" className="lg:sticky lg:top-20 lg:self-start">
          <div className="panel">
            <div className="panel-head"><span className="label mb-0">Steps</span><span className="micro text-ink-faint">{pad(step)}/{pad(total)}</span></div>
            <ol className="py-2">
              {sections.map((s, i) => {
                const current = !showAll && step === i;
                const done = i < step || t.isCompleted;
                return (
                  <li key={i}>
                    <button
                      onClick={() => { setShowAll(false); setStep(i); }}
                      aria-current={current ? 'step' : undefined}
                      className={`flex w-full items-start gap-3 px-4 py-2 text-left text-body-sm ${
                        current ? 'bg-raised text-ink shadow-[inset_3px_0_0_rgb(var(--channel))]' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      <span className={`pixel w-5 shrink-0 pt-0.5 text-px-sm ${done || current ? 'text-channel' : 'text-ink-faint'}`}>
                        {i === 0 ? '>' : pad(i)}
                      </span>
                      <span className="min-w-0">{s.title}</span>
                      {done && i > 0 && <CheckCircle2 size={14} className="ml-auto mt-0.5 shrink-0 text-channel" aria-label="Done" />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <button onClick={() => setShowAll((v) => !v)} className="micro w-full border-t border-line-strong px-4 py-3 text-left font-semibold text-ink-faint hover:text-ink">
              {showAll ? '> Show one step at a time' : '> Show all steps on one page'}
            </button>
          </div>
          {t.modules.length > 0 && (
            <div className="mt-6">
              <p className="label text-ink-faint">Modules covered</p>
              <div className="flex flex-wrap gap-1.5">{t.modules.map((m) => <ModuleTag key={m} slug={m} />)}</div>
            </div>
          )}
        </nav>

        <article className="min-w-0">
          {showAll ? (
            <>
              {intro && <Markdown>{intro}</Markdown>}
              {steps.map((s, i) => (
                <section key={i} className="mt-12">
                  <h2 className="flex items-baseline gap-4 border-b border-line-strong pb-3 text-headline-md">
                    <span className="pixel text-px-md text-channel">{pad(i + 1)}</span> {s.title}
                  </h2>
                  <Markdown className="mt-6">{s.body}</Markdown>
                </section>
              ))}
              <div className="mt-12">{completeButton}</div>
            </>
          ) : (
            <>
              {total > 0 && (
                <div className="mb-8">
                  <div className="micro mb-2 flex justify-between text-ink-faint">
                    <span>{step === 0 ? 'Overview' : `Step ${pad(step)} of ${pad(total)}`}</span>
                    <span>Progress</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] items-center gap-3">
                    <div className="h-6 border border-line-strong bg-sunken p-[3px]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tutorial progress">
                      <div className="segments h-full transition-[width] duration-base ease-step" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="pixel w-[4ch] text-right text-px-sm text-channel">{pct}%</span>
                  </div>
                </div>
              )}
              {step > 0 && (
                <h2 className="flex items-baseline gap-4 border-b border-line-strong pb-3 text-headline-md">
                  <span className="pixel text-px-md text-channel">{pad(step)}</span> {current.title}
                </h2>
              )}
              <Markdown className={step > 0 ? 'mt-6' : ''}>{current.body || '_Nothing here yet._'}</Markdown>
              <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-line-strong pt-6">
                {step > 0 && (
                  <button className="btn-secondary" onClick={() => setStep(step - 1)}><ChevronLeft size={16} /> Previous</button>
                )}
                {!isLast && (
                  <button className="btn-primary ml-auto max-w-full" onClick={() => setStep(step + 1)}>
                    <span className="truncate">{step === 0 ? 'Start step 01' : `Next: ${sections[step + 1].title}`}</span> <ChevronRight size={16} />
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
