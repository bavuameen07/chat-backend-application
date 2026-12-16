'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import WorkspaceSidebar from './WorkspaceSidebar';
import BrandLink from './BrandLink';
import ThemeToggle from './ThemeToggle';

export default function WorkspaceFrame({ children, selected = 'messages' }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  useEffect(() => { if (ready && !user) router.replace('/login'); }, [ready, user, router]);
  useEffect(() => { if (user) api('/conversations').then(response => setConversations(response.data.conversations || [])).catch(() => {}); }, [user]);
  if (!ready || !user) return <main className="flex min-h-screen items-center justify-center bg-background font-body text-body-md text-on-surface-variant">Loading your workspace…</main>;
  return <div className="min-h-screen flex bg-surface">
    <WorkspaceSidebar user={user} conversations={conversations} selected={selected}/>
    <div className="min-w-0 flex-1">
      <header className="flex items-center justify-between gap-md border-b border-border bg-surface px-lg py-md lg:hidden">
        <BrandLink size={26}/>
        <div className="flex items-center gap-sm">
          <ThemeToggle compact />
          <Link href="/chat" className="font-label text-label-md text-primary">Back to chats</Link>
        </div>
      </header>
      <main className="flex min-h-[calc(100vh-57px)] flex-col items-center bg-background p-xl md:min-h-screen md:p-2xl">{children}</main>
    </div>
  </div>;
}
