'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import AuthShell from '../../components/AuthShell';
import { api, json, setToken } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, ready, setUser } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [busy, setBusy] = useState(false);

  const hasMinLength = form.newPassword.length >= 8;
  const hasLetter = /[A-Za-z]/.test(form.newPassword);
  const hasNumber = /\d/.test(form.newPassword);
  const different = form.newPassword.length > 0 && form.currentPassword.length > 0 && form.newPassword !== form.currentPassword;
  const matches = form.confirmPassword.length > 0 && form.newPassword === form.confirmPassword;
  const canSubmit = !busy && form.currentPassword.length > 0 && hasMinLength && different && matches;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!form.currentPassword) { toast.error('Enter your current password.'); return; }
    if (!hasMinLength) { toast.error('New password must be at least 8 characters.'); return; }
    if (form.newPassword === form.currentPassword) { toast.error('New password must be different from your current password.'); return; }
    if (form.newPassword !== form.confirmPassword) { toast.error('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const res = await api('/auth/change-password', json('POST', form));
      // Backend returns a fresh token so this session stays signed in.
      if (res?.data?.token) setToken(res.data.token);
      if (res?.data?.user) setUser(res.data.user);
      toast.success('Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      router.push('/settings');
    } catch (error) {
      toast.error(error?.message || 'Unable to change password. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <main className="flex min-h-screen items-center justify-center bg-background font-body text-body-md text-on-surface-variant">Loading…</main>;
  if (!user) {
    return <AuthShell>
      <header className="flex flex-col gap-xs">
        <p className="font-label text-label-sm uppercase tracking-[0.18em] text-primary">Security</p>
        <h2 className="font-headline text-headline-lg text-on-surface">Sign in required</h2>
        <p className="font-body text-body-md text-on-surface-variant">You need to sign in before you can change your password.</p>
      </header>
      <div className="flex flex-col gap-sm">
        <Link href="/login" className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Go to sign in</Link>
        <Link href="/forgot-password" className="inline-flex w-full items-center justify-center gap-sm rounded border border-border bg-surface px-lg py-md font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Forgot password instead</Link>
      </div>
    </AuthShell>;
  }

  return <AuthShell>
    <header className="flex flex-col gap-sm">
      <Link href="/settings" className="inline-flex w-fit items-center gap-xs rounded font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
        <span>Back to settings</span>
      </Link>
      <div className="flex items-start gap-md pt-xs">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-muted text-primary">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">lock</span>
        </div>
        <div className="flex flex-col gap-xs">
          <p className="font-label text-label-sm uppercase tracking-[0.18em] text-primary">Security</p>
          <h2 className="font-headline text-headline-lg text-on-surface">Change your password</h2>
          <p className="font-body text-body-md text-on-surface-variant">Update your password to keep your account secure.</p>
        </div>
      </div>
    </header>

    <form className="flex flex-col gap-lg" onSubmit={submit}>
      <PasswordField id="current-password" label="Current password" value={form.currentPassword} placeholder="Enter your current password" autoComplete="current-password"
        visible={show.current} onToggle={() => setShow(s => ({ ...s, current: !s.current }))} onChange={value => setForm(f => ({ ...f, currentPassword: value }))} />

      <div className="border-t border-border" aria-hidden="true" />

      <PasswordField id="new-password" label="New password" value={form.newPassword} placeholder="Create a strong new password" autoComplete="new-password"
        visible={show.next} onToggle={() => setShow(s => ({ ...s, next: !s.next }))} onChange={value => setForm(f => ({ ...f, newPassword: value }))} />

      <div className="flex flex-col gap-xs">
        <PasswordField id="confirm-password" label="Confirm new password" value={form.confirmPassword} placeholder="Re-enter your new password" autoComplete="new-password"
          visible={show.confirm} onToggle={() => setShow(s => ({ ...s, confirm: !s.confirm }))} onChange={value => setForm(f => ({ ...f, confirmPassword: value }))} />
        {form.confirmPassword.length > 0 && !matches && <p className="font-body text-body-sm text-error" role="status">Passwords do not match.</p>}
      </div>

      <div className="flex flex-col gap-xs rounded-md border border-border bg-muted/30 p-md" aria-label="Password requirements">
        <p className="font-label text-label-sm text-on-surface-variant">Password requirements</p>
        <Requirement met={hasMinLength} label="At least 8 characters" />
        <Requirement met={hasLetter} label="Contains a letter" />
        <Requirement met={hasNumber} label="Contains a number" />
        <Requirement met={different} label="Different from current password" />
        <Requirement met={matches} label="Passwords match" />
      </div>

      <div className="flex flex-col gap-sm">
        <button type="submit" disabled={!canSubmit} className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
          {busy ? <><span className="material-symbols-outlined animate-spin text-[18px]" aria-hidden="true">progress_activity</span><span>Saving changes…</span></> : <><span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock_reset</span><span>Save changes</span></>}
        </button>
        <p className="text-center font-body text-body-sm text-on-surface-variant">Changing your password will sign out other sessions for your security.</p>
      </div>
    </form>

    <footer className="border-t border-border pt-md text-center">
      <p className="font-body text-body-sm text-on-surface-variant">Forgot your current password? <Link href="/forgot-password" className="ml-xs font-label text-label-lg text-primary hover:text-deep-brand">Reset it here</Link></p>
    </footer>
  </AuthShell>;
}

function PasswordField({ id, label, value, onChange, placeholder, autoComplete, visible, onToggle }) {
  return <div className="flex flex-col gap-xs">
    <label htmlFor={id} className="font-label text-label-md text-on-surface">{label}</label>
    <div className="relative flex items-center">
      <input id={id} type={visible ? 'text' : 'password'} value={value} onChange={event => onChange(event.target.value)}
        placeholder={placeholder} autoComplete={autoComplete} minLength={id === 'current-password' ? 1 : 8} maxLength={128} required
        className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-md pl-md pr-3xl font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
      <button type="button" onClick={onToggle} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} className="absolute right-sm rounded p-xs text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{visible ? 'visibility_off' : 'visibility'}</span>
      </button>
    </div>
  </div>;
}

function Requirement({ met, label }) {
  return <p className={`flex items-center gap-xs font-body text-body-sm ${met ? 'text-on-success-container' : 'text-on-surface-variant'}`}>
    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{met ? 'check_circle' : 'radio_button_unchecked'}</span>
    <span>{label}</span>
  </p>;
}
