import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/ui/Field';
import Logo from '../components/layout/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function AuthShell({ title, children, footer }) {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:py-24">
      <Logo />
      <h1 className="mt-8 text-3xl font-extrabold">{title}</h1>
      <div className="mt-6">{children}</div>
      <p className="mt-6 text-sm text-paper-muted">{footer}</p>
    </div>
  );
}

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
    <AuthShell title="Sign in" footer={<>New here? <Link to="/register" state={{ from }} className="link">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email or username" htmlFor="login">
          <input id="login" className="input" autoComplete="username" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} required />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" type="password" className="input" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </Field>
        {error && <p className="text-sm text-coral" role="alert">{error}</p>}
        <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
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
    <AuthShell title="Create your developer account" footer={<>Already have an account? <Link to="/login" className="link">Sign in</Link></>}>
      <p className="-mt-2 mb-6 text-paper-muted">Submit games, write tutorials, review demos and keep a library of bookmarks.</p>
      <form onSubmit={submit} className="space-y-4">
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
        {errors.form && <p className="text-sm text-coral" role="alert">{errors.form}</p>}
        <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24">
      <p className="font-mono text-amber-400">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-paper-muted">The link may be old, or the game or tutorial was deleted.</p>
      <Link to="/" className="btn-secondary mt-6">Go to the home page</Link>
    </div>
  );
}
