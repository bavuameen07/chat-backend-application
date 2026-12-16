'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import WorkspaceFrame from '../../components/WorkspaceFrame';
import Avatar from '../../components/Avatar';
import { api, json } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', avatarUrl: '' });
  useEffect(() => { if (user) setForm({ name: user.name || '', bio: user.bio || '', avatarUrl: user.avatarUrl || '' }); }, [user]);
  async function save(event) {
    event.preventDefault(); if (busy) return; setBusy(true);
    try { const response = await api('/auth/me', json('PATCH', form)); setUser(response.data.user); setEditing(false); toast.success('Profile updated'); }
    catch (error) { toast.error(error.message); }
    finally { setBusy(false); }
  }
  return <WorkspaceFrame selected="profile"><div className="flex w-full max-w-2xl flex-col gap-xl">
    <header className="flex items-center justify-between gap-md"><div><h1 className="font-headline text-headline-md text-on-surface">Profile</h1><p className="mt-xs font-body text-body-md text-on-surface-variant">Manage how your identity appears across CHIT CHAT.</p></div><Link href="/chat" className="inline-flex items-center gap-xs rounded border border-border bg-surface px-md py-sm font-label text-label-md text-on-surface hover:bg-muted"><span className="material-symbols-outlined text-[18px]">arrow_back</span><span>Back to chats</span></Link></header>
    <section className="flex flex-col items-start justify-between gap-lg rounded-lg border border-border bg-surface p-xl shadow-[0_1px_3px_rgba(17,24,39,0.03)] sm:flex-row sm:items-center"><div className="flex items-center gap-lg"><Avatar user={user} size={80}/><div className="flex flex-col gap-xs"><div className="flex flex-wrap items-center gap-sm"><h2 className="font-headline text-headline-sm text-on-surface">{user?.name}</h2><span className="inline-flex items-center gap-xs rounded-full bg-success-container px-sm py-0.5 font-label text-label-sm text-on-success-container"><span className="h-2 w-2 rounded-full bg-success"/>{user?.isOnline ? 'Online' : 'Offline'}</span></div><p className="font-body text-body-md text-on-surface-variant">{user?.bio || 'CHIT CHAT member'}</p></div></div><button type="button" onClick={() => setEditing(value => !value)} className="rounded bg-primary px-lg py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand">{editing ? 'Cancel editing' : 'Edit profile'}</button></section>
    <form onSubmit={save} className="flex flex-col gap-lg rounded-lg border border-border bg-surface p-xl shadow-[0_1px_3px_rgba(17,24,39,0.03)]"><h3 className="border-b border-border pb-md font-title text-title-lg text-on-surface">Account information</h3>
      <div className="grid grid-cols-1 gap-lg sm:grid-cols-2">
        <ProfileField label="Full name"><input required minLength={2} maxLength={50} value={form.name} readOnly={!editing} onChange={event => setForm({ ...form, name: event.target.value })} className="w-full rounded border border-border bg-[rgb(var(--color-input))] px-md py-sm font-body text-body-md text-on-surface focus:bg-[rgb(var(--color-input))] focus:outline-none focus:ring-2 focus:ring-primary/30 read-only:cursor-default"/></ProfileField>
        <ProfileField label="Email"><input type="email" value={user?.email || ''} readOnly className="w-full cursor-default rounded border border-border bg-[rgb(var(--color-input))] px-md py-sm font-body text-body-md text-on-surface-variant"/></ProfileField>
        <ProfileField label="Phone"><input value="Not collected by this workspace" readOnly aria-describedby="phone-note" className="w-full cursor-not-allowed rounded border border-border bg-[rgb(var(--color-input))] px-md py-sm font-body text-body-md text-on-surface-variant"/><span id="phone-note" className="font-body text-xs text-on-surface-variant">Phone numbers arenâ€™t stored by the current account service.</span></ProfileField>
        <ProfileField label="Online status"><div className="flex min-h-[42px] items-center gap-sm rounded border border-border bg-[rgb(var(--color-input))] px-md py-sm font-body text-body-md text-on-surface-variant"><span className={`h-2 w-2 rounded-full ${user?.isOnline ? 'bg-success' : 'bg-slate-400'}`}/>{user?.isOnline ? 'Online' : 'Offline â€” managed automatically'}</div></ProfileField>
        <ProfileField label="Bio"><textarea rows={3} maxLength={200} readOnly={!editing} value={form.bio} onChange={event => setForm({ ...form, bio: event.target.value })} placeholder="A little about you" className="w-full resize-y rounded border border-border bg-[rgb(var(--color-input))] px-md py-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:bg-[rgb(var(--color-input))] focus:outline-none focus:ring-2 focus:ring-primary/30 read-only:cursor-default"/></ProfileField>
        {editing && <ProfileField label="Avatar image URL"><input type="url" maxLength={500} value={form.avatarUrl} onChange={event => setForm({ ...form, avatarUrl: event.target.value })} placeholder="https://â€¦" className="w-full rounded border border-border bg-[rgb(var(--color-input))] px-md py-sm font-body text-body-md text-on-surface focus:bg-[rgb(var(--color-input))] focus:outline-none focus:ring-2 focus:ring-primary/30"/></ProfileField>}
      </div>
      {editing && <div className="flex justify-end gap-sm"><button type="button" onClick={() => setEditing(false)} className="rounded border border-border bg-surface px-lg py-sm font-label text-label-lg text-on-surface hover:bg-muted">Cancel</button><button disabled={busy} className="rounded bg-primary px-lg py-sm font-label text-label-lg text-on-primary hover:bg-deep-brand disabled:opacity-60">{busy ? 'Savingâ€¦' : 'Save changes'}</button></div>}
    </form>
  </div></WorkspaceFrame>;
}

function ProfileField({ label, children }) { return <label className="flex flex-col gap-xs"><span className="font-label text-label-md text-on-surface-variant">{label}</span>{children}</label>; }


