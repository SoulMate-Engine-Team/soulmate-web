import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/ui/Field';
import Logo from '../components/layout/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { useAchievements } from '../context/AchievementsContext';

// Sign-in / register: a single framed terminal window on the dot grid
function AuthShell({ title, step, children, footer }) {
  return (
    <div className="dotgrid px-4 py-16 sm:py-24">
      <div className="panel mx-auto max-w-md">
        <div className="panel-head">
          <Logo />
          <span className="micro text-ink-faint">{step}</span>
        </div>
        <div className="p-6 sm:p-8">
          <h1 className="headline text-headline-md">{title}</h1>
          <div className="mt-6">{children}</div>
        </div>
        <p className="border-t border-line-strong px-6 py-4 text-body-sm text-ink-muted sm:px-8">{footer}</p>
      </div>
    </div>
  );
}

const formError = (msg) => <p className="text-[12px] font-medium leading-4 text-signal" role="alert">ERR · {msg}</p>;

export function LoginPage() {
  const { login, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ login: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = location.state?.from || '/';

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await login(form.login, form.password);
      toast(`Signed in as ${u.displayName}`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="sign in." step="Auth · 01/01" footer={<>New here? <Link to="/register" state={{ from }} className="link">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Email or username" htmlFor="login">
          <input id="login" className="input" autoComplete="username" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} required />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" type="password" className="input" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </Field>
        {error && formError(error)}
        <button className="btn-primary btn-lg w-full" disabled={busy}>{busy ? <>Signing in<span className="spin" /></> : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', displayName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const from = location.state?.from || '/';

  if (user) return <Navigate to={from} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await register({ ...form, displayName: form.displayName || undefined });
      toast('Account created. Welcome to Soul-Mate.');
      navigate(from, { replace: true });
    } catch (err) {
      const fields = Object.fromEntries((err.details || []).map((d) => [d.field, d.message]));
      setErrors(Object.keys(fields).length ? fields : { form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="create your developer account." step="Register · 01/01" footer={<>Already have an account? <Link to="/login" className="link">Sign in</Link></>}>
      <p className="-mt-2 mb-6 text-body-sm text-ink-muted">Submit games, write tutorials, review demos and keep a library of bookmarks.</p>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Username" htmlFor="r-user" hint="Letters, numbers, _ and -. This is your profile address." error={errors.username}>
          <input id="r-user" className="input" autoComplete="username" value={form.username} onChange={set('username')} required />
        </Field>
        <Field label="Display name (optional)" htmlFor="r-name" error={errors.displayName}>
          <input id="r-name" className="input" autoComplete="name" value={form.displayName} onChange={set('displayName')} />
        </Field>
        <Field label="Email" htmlFor="r-email" error={errors.email}>
          <input id="r-email" type="email" className="input" autoComplete="email" value={form.email} onChange={set('email')} required />
        </Field>
        <Field label="Password" htmlFor="r-pass" hint="At least 8 characters." error={errors.password}>
          <input id="r-pass" type="password" className="input" autoComplete="new-password" value={form.password} onChange={set('password')} required />
        </Field>
        {errors.form && formError(errors.form)}
        <button className="btn-primary btn-lg w-full" disabled={busy}>{busy ? <>Creating account<span className="spin" /></> : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}

// 404: a lost wizard NPC. Choices are buttons (and number keys), the reply types out unless calm mode is on.
const WIZARD = [
  '.......HH.......',
  '......HHHH......',
  '.....HHHHHH.....',
  '....HHHHHHHH....',
  '..HHHHHHHHHHHH..',
  '....FFFFFFFF....',
  '....F.FFFF.F....',
  '....FFFFFFFF.S..',
  '...BBBBBBBBBBS..',
  '....BBBBBBBB.S..',
  '.....BBBBBB..S..',
  '....RRRRRRRR.S..',
  '...RRRRRRRRRRS..',
  '...RRRRRRRRRRS..',
  '..RRRRRRRRRRRRS.',
  '..RR.RR..RR.RRS.'
];
const PAINT = { H: 'fill-channel', F: 'fill-ink', B: 'fill-ink-muted', R: 'fill-line-strong', S: 'fill-ink-faint' };

function Typed({ text, calm }) {
  const [n, setN] = useState(calm ? text.length : 0);
  useEffect(() => {
    if (calm) return setN(text.length);
    setN(0);
    const t = setInterval(() => setN((k) => (k >= text.length ? (clearInterval(t), k) : k + 1)), 18);
    return () => clearInterval(t);
  }, [text, calm]);
  return <span>{text.slice(0, n)}{n < text.length && <span className="cursor" aria-hidden="true" />}</span>;
}

export function NotFoundPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { calm } = useSettings();
  const { unlock } = useAchievements();
  const [reply, setReply] = useState(`Oh! A traveller. I was looking for ${pathname} too. My map says no page lives here any more. What shall we do?`);

  useEffect(() => unlock('wizard'), [unlock]);

  const choices = [
    ['Where am I?', () => setReply('This is the void between pages. Links go stale, and games or tutorials get deleted. You are safe, just slightly lost.')],
    ['Show me the games', () => navigate('/games')],
    ['Take me to the tutorials', () => navigate('/tutorials')],
    ['I will search for it', () => window.dispatchEvent(new Event('soulmate:palette'))],
    ['Return home', () => navigate('/')]
  ];

  useEffect(() => {
    const key = (e) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < choices.length && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) choices[i][1]();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  return (
    <div className="dotgrid px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl">
        <p className="pixel aberr text-px-lg font-bold text-channel">404</p>
        <h1 className="headline mt-4 text-headline-md">file not found.</h1>
        <div className="mt-10 flex items-end gap-6">
          <svg viewBox="0 0 16 16" width="96" height="96" shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
            {WIZARD.flatMap((row, y) => [...row].map((c, x) => PAINT[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={PAINT[c]} />))}
          </svg>
          <div className="panel flex-1">
            <div className="panel-head"><span className="label mb-0">Wandering wizard</span><span className="micro text-ink-faint">NPC</span></div>
            <p className="min-h-[72px] p-5 text-body text-ink" aria-live="polite"><Typed text={reply} calm={calm} /></p>
          </div>
        </div>
        <ol className="mt-6 space-y-2">
          {choices.map(([label, run], i) => (
            <li key={label}>
              <button onClick={run} className="group flex w-full items-center gap-4 border border-line-strong bg-surface px-4 py-3 text-left text-body-sm text-ink-muted hover:border-channel hover:text-ink">
                <span className="pixel text-px-sm text-channel">{i + 1}</span> {label}
                <span className="ml-auto text-ink-faint opacity-0 group-hover:opacity-100" aria-hidden="true">◂</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="micro mt-4 text-ink-faint">Press 1-5 to choose</p>
      </div>
    </div>
  );
}
