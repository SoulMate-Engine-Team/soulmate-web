import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/ui/Field';
import Logo from '../components/layout/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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

export function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <div className="dotgrid px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-xl">
        <p className="pixel aberr text-px-xl font-bold text-channel">404</p>
        <ol className="log mt-8 space-y-1 text-ink-muted">
          <li className="flex gap-2"><span>Resolving {pathname.toUpperCase()}</span><span className="flex-1 border-b border-dotted border-line-strong" /><span className="text-signal">Fail</span></li>
          <li className="flex gap-2"><span>Checking games and tutorials</span><span className="flex-1 border-b border-dotted border-line-strong" /><span className="text-signal">Fail</span></li>
        </ol>
        <h1 className="headline mt-8 text-headline-md">file not found.</h1>
        <p className="mt-4 text-ink-muted">The link may be old, or the game or tutorial was deleted.</p>
        <Link to="/" className="btn-secondary mt-8">&lt; Return to home</Link>
      </div>
    </div>
  );
}
