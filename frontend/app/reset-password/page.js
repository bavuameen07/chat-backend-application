'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AuthShell from '../../components/AuthShell';
import { api, json } from '../../lib/api';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [tokenChecked, setTokenChecked] = useState(false);
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token') || '';
    setToken(t.trim());
    setTokenChecked(true);
  }, []);

  const password = form.password;
  const confirm = form.confirmPassword;
  const hasMinLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirm;
  const canSubmit = Boolean(token) && hasMinLength && passwordsMatch && !busy;

  async function submit(event) {
    event.preventDefault();
    if (!token) { toast.error('This reset link is invalid. Please request a new one.'); return; }
    if (!hasMinLength) { toast.error('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { toast.error('Passwords do not match.'); return; }
    if (busy) return;
    setBusy(true);
    try {
      await api('/auth/reset-password', json('POST', { token, password, confirmPassword: confirm }));
      setDone(true);
      toast.success('Password reset successfully');
    } catch (error) {
      const msg = error?.message || 'Unable to reset password. Please try again.';
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return <AuthShell>
    <header className="flex flex-col gap-xs">
      <p className="font-label text-label-sm uppercase tracking-[0.18em] text-primary">Password recovery</p>
      <h2 className="font-headline text-headline-lg text-on-surface">Set a new password</h2>
      <p className="font-body text-body-md text-on-surface-variant">Choose a strong new password for your CHIT CHAT account.</p>
    </header>

    {!tokenChecked ? <div className="flex items-center justify-center py-2xl" aria-label="Loading">
      <span className="material-symbols-outlined animate-spin text-[28px] text-primary" aria-hidden="true">progress_activity</span>
    </div> : !token ? <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-md rounded-md border border-error/20 bg-error-container/40 p-lg">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-error-container text-error">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">link_off</span>
        </div>
        <div className="flex flex-col gap-xs">
          <p className="font-title text-title-md text-on-surface">This reset link is invalid</p>
          <p className="font-body text-body-md text-on-surface-variant">The password reset link is missing or malformed. Please request a new reset link to continue.</p>
        </div>
      </div>
      <div className="flex flex-col gap-sm">
        <Link href="/forgot-password" className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Request a new link</Link>
        <Link href="/login" className="inline-flex w-full items-center justify-center gap-sm rounded border border-border bg-surface px-lg py-md font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Back to sign in</Link>
      </div>
    </div> : done ? <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-md rounded-md border border-border bg-muted/40 p-lg">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-success-container text-on-success-container">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">check_circle</span>
        </div>
        <div className="flex flex-col gap-xs">
          <p className="font-title text-title-md text-on-surface">Password updated</p>
          <p className="font-body text-body-md text-on-surface-variant">Your password has been reset successfully. You can now sign in with your new password.</p>
        </div>
      </div>
      <Link href="/login" className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span>Return to sign in</span>
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
      </Link>
    </div> : <form className="flex flex-col gap-lg" onSubmit={submit}>
      <div className="flex flex-col gap-xs">
        <label htmlFor="reset-password" className="font-label text-label-md text-on-surface">New password</label>
        <div className="relative flex items-center">
          <input id="reset-password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })}
            placeholder="Create a strong password" autoComplete="new-password" minLength={8} maxLength={128} required
            className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-md pl-md pr-3xl font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
          <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-sm rounded p-xs text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{showPassword ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-xs">
        <label htmlFor="reset-confirm" className="font-label text-label-md text-on-surface">Confirm new password</label>
        <div className="relative flex items-center">
          <input id="reset-confirm" type={showConfirm ? 'text' : 'password'} value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })}
            placeholder="Re-enter your new password" autoComplete="new-password" minLength={8} maxLength={128} required
            className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-md pl-md pr-3xl font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
          <button type="button" onClick={() => setShowConfirm(value => !value)} aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'} className="absolute right-sm rounded p-xs text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{showConfirm ? 'visibility_off' : 'visibility'}</span>
          </button>
        </div>
        {confirm.length > 0 && !passwordsMatch && <p className="font-body text-body-sm text-error" role="status">Passwords do not match.</p>}
      </div>

      <div className="flex flex-col gap-xs rounded-md border border-border bg-muted/30 p-md" aria-label="Password requirements">
        <p className="font-label text-label-sm text-on-surface-variant">Password requirements</p>
        <Requirement met={hasMinLength} label="At least 8 characters" />
        <Requirement met={hasLetter} label="Contains a letter" />
        <Requirement met={hasNumber} label="Contains a number" />
        <Requirement met={passwordsMatch} label="Passwords match" />
      </div>

      <div className="flex flex-col gap-sm">
        <button type="submit" disabled={!canSubmit} className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? <><span className="material-symbols-outlined animate-spin text-[18px]" aria-hidden="true">progress_activity</span><span>Updating password…</span></> : <span>Reset password</span>}
        </button>
        <p className="text-center font-body text-body-sm text-on-surface-variant">This reset link can be used once and expires 15 minutes after it was sent.</p>
      </div>
    </form>}

    <footer className="border-t border-border pt-md text-center">
      <p className="font-body text-body-sm text-on-surface-variant">Need a new link? <Link href="/forgot-password" className="ml-xs font-label text-label-lg text-primary hover:text-deep-brand">Forgot password</Link></p>
    </footer>
  </AuthShell>;
}

function Requirement({ met, label }) {
  return <p className={`flex items-center gap-xs font-body text-body-sm ${met ? 'text-on-success-container' : 'text-on-surface-variant'}`}>
    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{met ? 'check_circle' : 'radio_button_unchecked'}</span>
    <span>{label}</span>
  </p>;
}
