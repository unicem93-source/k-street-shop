import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { PageTitle } from '../components/Layout';
import { TextField } from '../components/TextField';
import { safeReturnPath, type SignUpErrors, type SignUpValues } from '../lib/auth';
import { useAuth } from '../state/AuthContext';

const FIELDS = ['name', 'email', 'password', 'confirm'] as const;

export function SignUpPage() {
  const { user, signUp } = useAuth();
  const [params] = useSearchParams();
  const next = safeReturnPath(params.get('next'));
  const [values, setValues] = useState<SignUpValues>({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={next} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await signUp(values);
    setBusy(false);
    setErrors(result);
    const firstInvalid = FIELDS.find((f) => result[f]);
    if (firstInvalid) document.getElementById(`signup-${firstInvalid}`)?.focus();
  };

  const set = (field: keyof SignUpValues) => (e: ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  return (
    <section className="auth-card">
      <PageTitle title="Create account" />
      <h1>Create account</h1>
      <p className="notice">
        <strong>Demo only:</strong> your account is stored in this browser, with the password hashed. Please don’t use
        a real password; a made-up email is fine.
      </p>
      <form noValidate onSubmit={handleSubmit}>
        <TextField id="signup-name" label="Name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />
        <TextField
          id="signup-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={set('email')}
          error={errors.email}
        />
        <TextField
          id="signup-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, including a letter and a number."
          value={values.password}
          onChange={set('password')}
          error={errors.password}
        />
        <TextField
          id="signup-confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
        />
        <button type="submit" className="button button-wide" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to={`/account/login?next=${encodeURIComponent(next)}`}>Log in</Link>
      </p>
    </section>
  );
}
