import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { PageTitle } from '../components/Layout';
import { TextField } from '../components/TextField';
import { safeReturnPath, type LogInErrors, type LogInValues } from '../lib/auth';
import { useAuth } from '../state/AuthContext';

export function LoginPage() {
  const { user, logIn } = useAuth();
  const [params] = useSearchParams();
  const next = safeReturnPath(params.get('next'));
  const [values, setValues] = useState<LogInValues>({ email: '', password: '' });
  const [errors, setErrors] = useState<LogInErrors & { form?: string }>({});
  const [busy, setBusy] = useState(false);

  // One rule handles every case: once someone is signed in, send them on.
  if (user) return <Navigate to={next} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await logIn(values);
    setBusy(false);
    setErrors(result);
    const firstInvalid = (['email', 'password'] as const).find((f) => result[f]);
    if (firstInvalid) document.getElementById(`login-${firstInvalid}`)?.focus();
  };

  const set = (field: keyof LogInValues) => (e: ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  return (
    <section className="auth-card">
      <PageTitle title="Log in" />
      <h1>Log in</h1>
      <p className="notice">
        <strong>Demo accounts</strong> live only in this browser. Please don’t use a real password.
      </p>
      <form noValidate onSubmit={handleSubmit}>
        {errors.form && (
          <p className="form-error-summary" role="alert" data-testid="login-error">
            {errors.form}
          </p>
        )}
        <TextField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={set('email')}
          error={errors.email}
        />
        <TextField
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={set('password')}
          error={errors.password}
        />
        <button type="submit" className="button button-wide" disabled={busy}>
          {busy ? 'Signing in…' : 'Log in'}
        </button>
      </form>
      <p className="auth-switch">
        New here? <Link to={`/account/signup?next=${encodeURIComponent(next)}`}>Create an account</Link>
      </p>
    </section>
  );
}
