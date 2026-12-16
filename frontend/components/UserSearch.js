'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Avatar from './Avatar';
import { api } from '../lib/api';

export default function UserSearch({ onChoose, placeholder = 'Search workspace...' }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!query.trim()) { setUsers([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try { const response = await api(`/auth/users?q=${encodeURIComponent(query.trim())}&limit=8`); setUsers(response.data.users || []); }
      catch { setUsers([]); }
      finally { setLoading(false); }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);
  function choose(person) {
    setQuery(''); setUsers([]);
    if (onChoose) onChoose(person);
    else router.push(`/chat/new?q=${encodeURIComponent(person.name)}`);
  }
  return <div className="relative z-20">
    <label className="relative flex items-center">
      <span aria-hidden="true" className="material-symbols-outlined pointer-events-none absolute left-md text-[18px] text-on-surface-variant">search</span>
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={placeholder} aria-label="Search people" className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-sm pl-2xl pr-md font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
    </label>
    {query.trim() && <div className="absolute left-0 right-0 top-full mt-1 max-h-72 overflow-y-auto rounded-md border border-border bg-surface p-xs shadow-[0_12px_32px_rgba(23,37,84,0.12)]">
      {loading ? <p className="px-md py-sm text-body-sm text-on-surface-variant">Searching peopleâ€¦</p>
        : users.length ? users.map(person => <button key={person._id} type="button" onClick={() => choose(person)} className="flex w-full items-center gap-sm rounded px-sm py-sm text-left hover:bg-background">
          <Avatar user={person} size={36} online={person.isOnline} />
          <span className="min-w-0 flex-1"><span className="block truncate font-title text-title-sm text-on-surface">{person.name}</span><span className="block truncate font-body text-body-sm text-on-surface-variant">{person.email}</span></span>
        </button>)
          : <p className="px-md py-sm text-body-sm text-on-surface-variant">No people found.</p>}
    </div>}
  </div>;
}

