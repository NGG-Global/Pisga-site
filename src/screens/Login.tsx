import { Lock, Mail } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { DemoStrip } from '../components/Shell';
import { ICON, Loading } from '../components/ui';
import { strings } from '../content/strings';
import { api } from '../data';
import { UserFacingError } from '../data/api';
import { DEMO_ROLE_KEY, demoRole, resetDemo } from '../data/demoApi';
import type { Role } from '../data/types';
import { DEMO_MODE } from '../lib/env';
import { DEMO_TODAY_KEY, today } from '../lib/today';
import { brand } from '../theme/brand';

const MIN_PASSWORD = 10;

/**
 * The entry screens: a faint ridge at the top (the screen's one background motif), the logo,
 * and at the foot the brush stroke with the parent-brand line.
 */
function EntryFrame({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="app">
      <DemoStrip />
      <main className="entry">
        <img className="entry__ridge" src={brand.graphics.ridge} alt="" aria-hidden="true" />
        <div className="entry__body">
          <img className="entry__logo" src={brand.logos.color} alt={brand.logoAlt} />
          <div className="entry__title">
            <h1 className="h1" style={{ fontSize: 'var(--text-h1-mobile)' }}>
              {title}
            </h1>
            {intro && <p className="muted">{intro}</p>}
          </div>
          {children}
          <div className="entry__foot">
            <img className="entry__swoosh" src={brand.graphics.swoosh} alt="" aria-hidden="true" />
            <div className="entry__client">
              <img src={brand.logos.client} alt={brand.clientLogoAlt} />
              <span>{brand.loginFooterLine}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function DemoControls() {
  const [role, setRole] = useState<Role>(demoRole);
  const [date, setDate] = useState(today);
  return (
    <div className="demo-box">
      <span className="muted">{strings.demo.loginHint}</span>
      <div className="field">
        <label htmlFor="demo-role">{strings.demo.role}</label>
        <select
          id="demo-role"
          className="select"
          value={role}
          onChange={(e) => {
            const next = e.target.value as Role;
            setRole(next);
            localStorage.setItem(DEMO_ROLE_KEY, next);
          }}
        >
          {(Object.keys(strings.roles) as Role[]).map((r) => (
            <option key={r} value={r}>
              {strings.roles[r]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="demo-date">{strings.demo.date}</label>
        <input
          id="demo-date"
          className="input"
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            if (e.target.value) localStorage.setItem(DEMO_TODAY_KEY, e.target.value);
            else localStorage.removeItem(DEMO_TODAY_KEY);
          }}
        />
      </div>
      <button
        type="button"
        className="link"
        onClick={() => {
          resetDemo();
          localStorage.removeItem(DEMO_TODAY_KEY);
          window.location.reload();
        }}
      >
        {strings.demo.reset}
      </button>
    </div>
  );
}

function EmailField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="field">
      <label htmlFor="email">{strings.login.email}</label>
      <div className="input-wrap">
        <Mail {...ICON} />
        <input id="email" type="email" dir="ltr" autoComplete="username" placeholder="name@example.com" required value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, error, describedBy }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  error?: boolean;
  describedBy?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`input-wrap${error ? ' input-wrap--error' : ''}`}>
        <Lock {...ICON} />
        <input id={id} type="password" dir="ltr" autoComplete={autoComplete} required aria-invalid={error || undefined} aria-describedby={describedBy} value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

export function Login() {
  const { state } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state.status === 'signedIn') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : '/'} replace />;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api().signIn(email.trim(), password);
    } catch (e) {
      setError(e instanceof UserFacingError ? e.message : strings.login.unavailable);
      setBusy(false);
    }
  }

  return (
    <EntryFrame title={strings.login.title} intro={strings.login.intro}>
      <form className="entry__form" onSubmit={submit} noValidate>
        <EmailField value={email} onChange={setEmail} />
        <div className="stack gap-2">
          <PasswordField id="password" label={strings.login.password} value={password} onChange={setPassword} autoComplete="current-password" error={!!error} describedBy={error ? 'login-error' : undefined} />
          {error && (
            <span id="login-error" className="field__error" role="alert">
              {error}
            </span>
          )}
        </div>
        <button type="submit" className="btn btn--primary btn--block" disabled={busy || state.status === 'loading'}>
          {busy ? strings.login.submitting : strings.login.submit}
        </button>
        <Link className="link link--underline" style={{ alignSelf: 'center' }} to="/forgot-password">
          {strings.login.forgot}
        </Link>
      </form>
      {DEMO_MODE && <DemoControls />}
    </EntryFrame>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await api().requestPasswordReset(email.trim());
    } catch {
      /* The same confirmation is shown whether or not the address is registered. */
    }
    setSent(true);
    setBusy(false);
  }

  return (
    <EntryFrame title={strings.password.forgotTitle} intro={sent ? undefined : strings.password.forgotText}>
      <form className="entry__form" onSubmit={submit} noValidate>
        {sent ? (
          <p className="note note--ok" role="status">
            {strings.password.sent}
          </p>
        ) : (
          <>
            <EmailField value={email} onChange={setEmail} />
            <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
              {strings.password.sendLink}
            </button>
          </>
        )}
        <Link className="link link--underline" style={{ alignSelf: 'center' }} to="/login">
          {strings.password.backToLogin}
        </Link>
      </form>
    </EntryFrame>
  );
}

/** Reached from the link in the password e-mail, for first-time set-up and for resets. */
export function ResetPassword() {
  const { state } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < MIN_PASSWORD) return setError(strings.password.tooShort);
    if (password !== confirm) return setError(strings.password.mismatch);
    setBusy(true);
    setError(null);
    try {
      await api().updatePassword(password);
      navigate('/', { replace: true });
    } catch {
      setError(strings.password.failed);
      setBusy(false);
    }
  }

  return (
    <EntryFrame title={strings.password.resetTitle}>
      <form className="entry__form" onSubmit={submit} noValidate>
        {state.status === 'loading' && <Loading />}
        {(state.status === 'signedOut' || state.status === 'error') && (
          <>
            <p className="note note--error" role="alert">
              {strings.password.invalidLink}
            </p>
            <Link className="link link--underline" style={{ alignSelf: 'center' }} to="/forgot-password">
              {strings.password.forgotTitle}
            </Link>
          </>
        )}
        {state.status === 'signedIn' && (
          <>
            <div className="stack gap-2">
              <PasswordField id="new-password" label={strings.password.newPassword} value={password} onChange={setPassword} autoComplete="new-password" describedBy="password-rule" />
              <span id="password-rule" className="field__hint">
                {strings.password.rule}
              </span>
            </div>
            <div className="stack gap-2">
              <PasswordField id="confirm-password" label={strings.password.confirmPassword} value={confirm} onChange={setConfirm} autoComplete="new-password" error={!!error} describedBy={error ? 'reset-error' : undefined} />
              {error && (
                <span id="reset-error" className="field__error" role="alert">
                  {error}
                </span>
              )}
            </div>
            <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
              {strings.password.savePassword}
            </button>
          </>
        )}
      </form>
    </EntryFrame>
  );
}

/** A signed-in user of another NGG app who is not a member of this programme. */
export function NoAccess() {
  const { signOut } = useAuth();
  return (
    <EntryFrame title={strings.login.noAccessTitle} intro={strings.login.noAccessText}>
      <button type="button" className="btn btn--secondary btn--block" onClick={() => void signOut()}>
        {strings.login.signOut}
      </button>
    </EntryFrame>
  );
}
