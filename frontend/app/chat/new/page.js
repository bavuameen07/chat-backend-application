'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import WorkspaceFrame from '../../../components/WorkspaceFrame';
import Avatar from '../../../components/Avatar';
import { api, json } from '../../../lib/api';

export default function NewConversationPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState('');
  useEffect(() => { setQuery(new URLSearchParams(window.location.search).get('q') || ''); }, []);
  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try { const response = await api(`/auth/users?q=${encodeURIComponent(query.trim())}&limit=20`); setPeople(response.data.users || []); }
      catch (error) { toast.error(error.message); setPeople([]); }
      finally { setLoading(false); }
    }, query ? 220 : 0);
    return () => clearTimeout(timer);
  }, [query]);
  async function startConversation(person) {
    setStarting(person._id);
    try { const response = await api('/conversations/direct', json('POST', { participantId: person._id })); router.push(`/chat?conversationId=${response.data.conversation._id}`); }
    catch (error) { toast.error(error.message); }
    finally { setStarting(''); }
  }
  return <WorkspaceFrame><div className="flex w-full max-w-2xl flex-col gap-xl">
    <header className="flex items-center justify-between gap-md"><div><h1 className="font-headline text-headline-md text-on-surface">New conversation</h1><p className="mt-xs font-body text-body-md text-on-surface-variant">Find someone in your workspace to start a direct message.</p></div><Link href="/chat" className="inline-flex shrink-0 items-center gap-xs rounded border border-border bg-surface px-md py-sm font-label text-label-md text-on-surface hover:bg-muted"><span className="material-symbols-outlined text-[18px]">arrow_back</span><span>Back to chats</span></Link></header>
    <section className="flex flex-col gap-md rounded-lg border border-border bg-surface p-lg shadow-[0_1px_3px_rgba(17,24,39,0.03)]">
      <label className="relative flex items-center"><span className="material-symbols-outlined pointer-events-none absolute left-md text-[20px] text-on-surface-variant">search</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search people by name or email..." aria-label="Search people" className="w-full rounded border border-border bg-background py-md pl-2xl pr-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:bg-[rgb(var(--color-input))] focus:outline-none focus:ring-2 focus:ring-primary/20"/></label>
      <div className="flex items-center justify-between"><span className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">{query ? 'Search results' : 'People in your workspace'}</span></div>
      <div className="divide-y divide-border">{loading ? <div className="space-y-4 py-md"><div className="h-12 animate-pulse rounded bg-background"/><div className="h-12 animate-pulse rounded bg-background"/><div className="h-12 animate-pulse rounded bg-background"/></div> : people.length ? people.map(person => <div key={person._id} className="flex items-center justify-between gap-md py-md"><div className="flex min-w-0 items-center gap-md"><Avatar user={person} size={44} online={person.isOnline}/><div className="min-w-0"><p className="truncate font-title text-title-sm text-on-surface">{person.name}</p><p className="truncate font-body text-body-sm text-on-surface-variant">{person.isOnline ? 'Online' : 'Offline'} Â· {person.email}</p></div></div><button type="button" disabled={Boolean(starting)} onClick={() => startConversation(person)} className="shrink-0 rounded bg-muted px-md py-sm font-label text-label-md text-on-muted transition-colors duration-state-change hover:bg-primary hover:text-on-primary disabled:opacity-60">{starting === person._id ? 'Openingâ€¦' : 'Start conversation'}</button></div>) : <div className="flex flex-col items-center gap-md px-lg py-3xl text-center"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-primary"><span className="material-symbols-outlined text-[28px]">person_search</span></div><div className="flex max-w-xs flex-col gap-xs"><h2 className="font-title text-title-md text-on-surface">No people found</h2><p className="font-body text-body-sm text-on-surface-variant">We couldnâ€™t find anyone matching that search. Try another name or email.</p></div>{query&&<button type="button" onClick={() => setQuery('')} className="rounded border border-border bg-surface px-md py-sm font-label text-label-md text-on-surface hover:bg-muted">Clear search</button>}</div>}</div>
    </section>
  </div></WorkspaceFrame>;
}

