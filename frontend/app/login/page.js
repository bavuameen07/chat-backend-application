'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import AuthShell from '../../components/AuthShell';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { authenticate } = useAuth();
  const router = useRouter();
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    setBusy(true);
    try { await authenticate('/auth/login', form); toast.success('Welcome back'); router.push('/chat'); }
    catch (error) { toast.error(error.message); }
    finally { setBusy(false); }
  }
  return <AuthShell>
    <header className="flex flex-col gap-xs"><h2 className="font-headline text-headline-lg text-on-surface">Welcome back</h2><p className="font-body text-body-md text-on-surface-variant">Sign in to your CHIT CHAT workspace.</p></header>
    <form className="flex flex-col gap-lg" onSubmit={submit}>
      <label className="flex flex-col gap-xs"><span className="font-label text-label-md text-on-surface">Email</span><input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="you@company.com" autoComplete="email" required className="w-full rounded border border-border bg-[rgb(var(--color-input))] px-md py-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"/></label>
      <div className="flex flex-col gap-xs"><div className="flex items-center justify-between"><label htmlFor="login-password" className="font-label text-label-md text-on-surface">Password</label><Link href="/forgot-password" className="font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-primary">Forgot password?</Link></div>
        <div className="relative flex items-center"><input id="login-password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} autoComplete="current-password" required className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-md pl-md pr-3xl font-body text-body-md text-on-surface transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-sm rounded p-xs text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="material-symbols-outlined text-[18px]">{showPassword ? 'visibility_off' : 'visibility'}</span></button></div>
      </div>
      <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-65">{busy ? 'Signing in…' : 'Sign In'}</button>
    </form>
    <footer className="border-t border-border pt-md text-center"><p className="font-body text-body-sm text-on-surface-variant">Don&apos;t have an account? <Link href="/register" className="ml-xs font-label text-label-lg text-primary hover:text-deep-brand">Create an account</Link></p></footer>
  </AuthShell>;
}
