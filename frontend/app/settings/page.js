'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import WorkspaceFrame from '../../components/WorkspaceFrame';
import Avatar from '../../components/Avatar';
import { getPreferences, savePreference } from '../../lib/preferences';
import { useAuth } from '../../context/AuthContext';
import { THEME_OPTIONS, useTheme } from '../../context/ThemeContext';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { preference, setTheme } = useTheme();
  const router = useRouter();
  const [preferences, setPreferences] = useState({ compactMessages: false, desktopNotifications: false, messageSound: false });
  useEffect(() => setPreferences(getPreferences()), []);
  function update(name, value) { setPreferences(savePreference(name, value)); }
  async function toggleNotifications(value) {
    if (value && !('Notification' in window)) { toast.error('This browser does not support desktop notifications'); return; }
    if (value && Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { toast.error('Notification permission was not granted'); return; }
    }
    update('desktopNotifications', value);
  }
  async function signOut() { await logout(); router.replace('/'); }

  function handleTheme(next) {
    // Add a short transition class for a smooth but quick theme change
    const root = document.documentElement;
    root.classList.add('theme-transition');
    setTheme(next);
    window.setTimeout(() => root.classList.remove('theme-transition'), 220);
  }

  return <WorkspaceFrame selected="settings"><div className="flex w-full max-w-2xl flex-col gap-xl">
    <header className="flex items-center justify-between gap-md"><div><h1 className="font-headline text-headline-md text-on-surface">Settings</h1><p className="mt-xs font-body text-body-md text-on-surface-variant">Workspace preferences, notifications, and privacy controls.</p></div><Link href="/chat" className="inline-flex items-center gap-xs rounded border border-border bg-surface px-md py-sm font-label text-label-md text-on-surface hover:bg-muted"><span className="material-symbols-outlined text-[18px]">arrow_back</span><span>Back to chats</span></Link></header>

    <section className="flex flex-col gap-lg rounded-lg border border-border bg-surface p-xl"><h2 className="border-b border-border pb-md font-title text-title-lg text-on-surface">Account &amp; Profile</h2><div className="flex items-center justify-between gap-md"><div className="flex items-center gap-md"><Avatar user={user} size={42}/><div><p className="font-title text-title-sm text-on-surface">{user?.name}</p><p className="font-body text-body-sm text-on-surface-variant">{user?.email}</p></div></div><Link href="/profile" className="rounded bg-muted px-md py-sm font-label text-label-md text-on-muted hover:bg-surface-hover">Edit profile</Link></div></section>

    <section className="flex flex-col gap-lg rounded-lg border border-border bg-surface p-xl">
      <h2 className="border-b border-border pb-md font-title text-title-lg text-on-surface">Security</h2>
      <div className="flex flex-col gap-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-md">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-primary">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">lock</span>
          </div>
          <div>
            <p className="font-title text-title-sm text-on-surface">Password</p>
            <p className="font-body text-body-sm text-on-surface-variant">Update your password to keep your account secure.</p>
          </div>
        </div>
        <Link href="/change-password" className="inline-flex w-full items-center justify-center gap-xs self-start rounded bg-muted px-md py-sm font-label text-label-md text-on-muted transition-colors duration-state-change hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto sm:self-auto">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock_reset</span>
          <span>Change password</span>
        </Link>
      </div>
    </section>

    <section className="flex flex-col gap-lg rounded-lg border border-border bg-surface p-xl">
      <h2 className="border-b border-border pb-md font-title text-title-lg text-on-surface">Appearance</h2>
      <div className="flex flex-col gap-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-title text-title-sm text-on-surface">Interface theme</p>
          <p className="font-body text-body-sm text-on-surface-variant">Choose light, dark, or follow your system preference.</p>
        </div>
        <div role="radiogroup" aria-label="Interface theme" className="inline-flex items-center gap-1 self-start rounded-md border border-border bg-background p-1">
          {THEME_OPTIONS.map(option => {
            const active = preference === option.value;
            return <button key={option.value} type="button" role="radio" aria-checked={active} onClick={() => handleTheme(option.value)}
              className={`inline-flex items-center gap-xs rounded px-md py-sm font-label text-label-md transition-all duration-150 ${active ? 'bg-surface text-primary shadow-sm ring-1 ring-border' : 'text-on-surface-variant hover:text-on-surface'}`}>
              <span className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${active ? 'rotate-0 scale-100' : '-rotate-12 scale-95'}`} aria-hidden="true">{option.icon}</span>
              <span>{option.label}</span>
            </button>;
          })}
        </div>
      </div>
      <div className="flex items-center gap-sm rounded-md bg-muted/60 px-md py-sm">
        <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">{preference === 'system' ? 'desktop_windows' : preference === 'dark' ? 'dark_mode' : 'light_mode'}</span>
        <p className="font-body text-body-sm text-on-surface-variant">
          {preference === 'system' ? 'System default: CHIT CHAT will match your device appearance automatically.' : preference === 'dark' ? 'Dark mode is on for a comfortable low-light workspace.' : 'Light mode is on for a clean, bright workspace.'}
        </p>
      </div>
      <PreferenceRow title="Compact message density" description="Show more messages at once in active threads"><input aria-label="Compact message density" type="checkbox" className="toggle-switch" checked={preferences.compactMessages} onChange={event => update('compactMessages', event.target.checked)}/></PreferenceRow>
    </section>

    <section className="flex flex-col gap-lg rounded-lg border border-border bg-surface p-xl"><h2 className="border-b border-border pb-md font-title text-title-lg text-on-surface">Notification preferences</h2><PreferenceRow title="Desktop notifications" description="Receive browser alerts while CHIT CHAT is in the background"><input aria-label="Desktop notifications" type="checkbox" className="toggle-switch" checked={preferences.desktopNotifications} onChange={event => toggleNotifications(event.target.checked)}/></PreferenceRow><PreferenceRow title="Message sound" description="Play a subtle chime for incoming messages while the page is in the background"><input aria-label="Message sound" type="checkbox" className="toggle-switch" checked={preferences.messageSound} onChange={event => update('messageSound', event.target.checked)}/></PreferenceRow></section>

    <section className="flex flex-col gap-lg rounded-lg border border-border bg-surface p-xl"><h2 className="border-b border-border pb-md font-title text-title-lg text-on-surface">Privacy information</h2><PreferenceRow title="Show online status" description="Online status is managed automatically while your socket is connected"><input aria-label="Show online status (managed by the workspace)" type="checkbox" className="toggle-switch" checked disabled/></PreferenceRow><PreferenceRow title="Read receipts" description="Read receipts are sent when you open a conversation"><input aria-label="Read receipts (managed by the workspace)" type="checkbox" className="toggle-switch" checked disabled/></PreferenceRow></section>

    <section className="flex items-center justify-between gap-md rounded-lg border border-border bg-surface p-xl"><div><p className="font-title text-title-sm text-on-surface">Sign out of CHIT CHAT</p><p className="font-body text-body-sm text-on-surface-variant">You can sign back in anytime with your email and password.</p></div><button type="button" onClick={signOut} className="rounded bg-error-container px-lg py-sm font-label text-label-lg text-on-error-container transition-colors duration-state-change hover:bg-error hover:text-on-error">Log out</button></section>
  </div></WorkspaceFrame>;
}

function PreferenceRow({ title, description, children }) { return <label className="flex cursor-pointer items-center justify-between gap-md"><span><span className="block font-title text-title-sm text-on-surface">{title}</span><span className="block font-body text-body-sm text-on-surface-variant">{description}</span></span>{children}</label>; }
