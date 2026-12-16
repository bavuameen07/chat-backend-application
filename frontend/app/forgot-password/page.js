'use client';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import AuthShell from '../../components/AuthShell';
import { api, json } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await api('/auth/forgot-password', json('POST', { email: email.trim() }));
      setSent(true);
      // This is a privacy-preserving acknowledgement, not a delivery claim:
      // unknown accounts and resend cooldowns intentionally get the same reply.
      toast.info('Request received');
      return res;
    } catch (error) {
      // Show a generic-safe message; do not reveal account existence.
      toast.error(error.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <AuthShell>
    <header className="flex flex-col gap-xs">
      <p className="font-label text-label-sm uppercase tracking-[0.18em] text-primary">Password recovery</p>
      <h2 className="font-headline text-headline-lg text-on-surface">Forgot your password?</h2>
      <p className="font-body text-body-md text-on-surface-variant">Enter the email address for your account and we&apos;ll send a secure reset link.</p>
    </header>

    {sent ? <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-md rounded-md border border-border bg-muted/40 p-lg">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-primary">
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">mark_email_read</span>
        </div>
        <div className="flex flex-col gap-xs">
          <p className="font-title text-title-md text-on-surface">Request received</p>
          <p className="font-body text-body-md text-on-surface-variant">If an account exists for <span className="font-medium text-on-surface">{email}</span>, a reset email will be sent when eligible. The link expires in 15 minutes and can only be used once.</p>
        </div>
        <p className="font-body text-body-sm text-on-surface-variant">Didn&apos;t get it? Check your spam folder, or try again with the correct email address.</p>
      </div>
      <div className="flex flex-col gap-sm">
        <button type="button" onClick={() => { setSent(false); }} className="inline-flex w-full items-center justify-center gap-sm rounded border border-border bg-surface px-lg py-md font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Use a different email</button>
        <Link href="/login" className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Back to sign in</Link>
      </div>
    </div> : <form className="flex flex-col gap-lg" onSubmit={submit}>
      <label className="flex flex-col gap-xs">
        <span className="font-label text-label-md text-on-surface">Email address</span>
        <input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@company.com" autoComplete="email" required maxLength={120}
          className="w-full rounded border border-border bg-[rgb(var(--color-input))] px-md py-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </label>
      <div className="flex flex-col gap-sm">
        <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-65">
          {busy ? <><span className="material-symbols-outlined animate-spin text-[18px]" aria-hidden="true">progress_activity</span><span>Sending reset link…</span></> : <><span>Send reset link</span><span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span></>}
        </button>
        <p className="text-center font-body text-body-sm text-on-surface-variant">For your security, we&apos;ll never confirm whether an email is registered.</p>
      </div>
    </form>}

    <footer className="border-t border-border pt-md text-center">
      <p className="font-body text-body-sm text-on-surface-variant">Remembered your password? <Link href="/login" className="ml-xs font-label text-label-lg text-primary hover:text-deep-brand">Back to sign in</Link></p>
    </footer>
  </AuthShell>;
}
