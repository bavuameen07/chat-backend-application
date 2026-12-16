'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import AuthShell from '../../components/AuthShell';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { authenticate } = useAuth();
  const router = useRouter();
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    setBusy(true);
    try { await authenticate('/auth/register', form); toast.success('Your account is ready'); router.push('/chat'); }
    catch (error) { toast.error(error.message); }
    finally { setBusy(false); }
  }
  return <AuthShell register>
    <header className="flex flex-col gap-xs"><h2 className="font-headline text-headline-lg text-on-surface">Create your account</h2><p className="font-body text-body-md text-on-surface-variant">Join CHIT CHAT and start connecting.</p></header>
    <form className="flex flex-col gap-md" onSubmit={submit}>
      <label className="flex flex-col gap-xs"><span className="font-label text-label-md text-on-surface">Full name</span><input type="text" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Your name" autoComplete="name" minLength={2} maxLength={50} required className="w-full rounded border border-border bg-[rgb(var(--color-input))] px-md py-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"/></label>
      <label className="flex flex-col gap-xs"><span className="font-label text-label-md text-on-surface">Email</span><input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="you@company.com" autoComplete="email" required className="w-full rounded border border-border bg-[rgb(var(--color-input))] px-md py-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"/></label>
      <label className="flex flex-col gap-xs"><span className="font-label text-label-md text-on-surface">Phone</span><input type="tel" disabled placeholder="Not collected by this workspace" aria-describedby="phone-not-supported" className="w-full cursor-not-allowed rounded border border-border bg-background px-md py-md font-body text-body-md text-on-surface-variant placeholder:text-on-surface-variant"/><span id="phone-not-supported" className="font-body text-xs text-on-surface-variant">Phone number is not stored by the current account service.</span></label>
      <div className="flex flex-col gap-xs"><label htmlFor="reg-password" className="font-label text-label-md text-on-surface">Password</label><div className="relative flex items-center"><input id="reg-password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} placeholder="Create a strong password" autoComplete="new-password" minLength={8} maxLength={128} required className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-md pl-md pr-3xl font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-sm rounded p-xs text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="material-symbols-outlined text-[18px]">{showPassword ? 'visibility_off' : 'visibility'}</span></button></div><span className="inline-flex items-center gap-xs pt-xs font-body text-body-sm text-on-surface-variant"><span className={`material-symbols-outlined text-[15px] ${form.password.length >= 8 ? 'text-on-success-container' : ''}`}>{form.password.length >= 8 ? 'check_circle' : 'radio_button_unchecked'}</span>8+ characters</span></div>
      <button type="submit" disabled={busy || form.password.length < 8} className="mt-sm inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-65">{busy ? 'Creating accountâ€¦' : 'Create Account'}</button>
    </form>
    <footer className="border-t border-border pt-md text-center"><p className="font-body text-body-sm text-on-surface-variant">Already have an account? <Link href="/login" className="ml-xs font-label text-label-lg text-primary hover:text-deep-brand">Sign in</Link></p></footer>
  </AuthShell>;
}

