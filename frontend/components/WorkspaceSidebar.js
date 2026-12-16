'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Avatar from './Avatar';
import BrandLink from './BrandLink';
import UserSearch from './UserSearch';
import ThemeToggle from './ThemeToggle';

const conversationTitle = (conversation, user) => conversation.type === 'group'
  ? conversation.name
  : (conversation.participants || []).find(person => String(person._id) !== String(user?._id))?.name || 'Direct message';

export default function WorkspaceSidebar({ user, conversations = [], activeConversation = null, selected = 'messages' }) {
  const router = useRouter();
  return <aside className="chat-sidebar hidden shrink-0 flex-col justify-between border-r border-border bg-surface-subtle lg:flex">
    <div className="flex flex-col gap-lg p-lg">
      <div className="flex items-center justify-between gap-sm px-xs">
        <BrandLink size={28} />
        <ThemeToggle compact className="shrink-0" />
      </div>
      <Link href="/chat/new" className="inline-flex w-full items-center justify-center gap-sm rounded bg-primary px-md py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit_square</span><span>New message</span>
      </Link>
      <UserSearch />
      <nav aria-label="Workspace navigation" className="flex flex-col gap-xs">
        <NavLink href="/chat" label="All messages" icon="inbox" filter="all" active={selected === 'all' || selected === 'messages'} />
        <NavLink href="/chat?filter=direct" label="Direct messages" icon="person" filter="direct" active={selected === 'direct'} />
        <NavLink href="/chat?filter=groups" label="Groups" icon="group" filter="groups" active={selected === 'groups'} />
      </nav>
      <div className="flex flex-col gap-sm border-t border-border pt-md">
        <p className="px-md font-label text-label-sm uppercase tracking-wider text-on-surface-variant">Recent</p>
        <div className="flex flex-col gap-xs">
          {conversations.slice(0, 3).map(conversation => <button key={conversation._id} type="button" onClick={() => { window.dispatchEvent(new CustomEvent('chit-chat:open-conversation',{detail:conversation._id})); router.push(`/chat?conversationId=${conversation._id}`); }} className={`flex items-center gap-sm rounded px-md py-xs text-left font-body text-body-sm transition-colors duration-state-change hover:bg-surface ${String(activeConversation?._id) === String(conversation._id) ? 'text-on-surface bg-surface' : 'text-on-surface-variant hover:text-on-surface'}`}>
            <span className={`h-2 w-2 shrink-0 rounded-full ${conversation.type === 'group' ? 'bg-primary' : otherOnline(conversation,user) ? 'bg-success' : 'bg-slate-400'}`} /><span className="truncate">{conversationTitle(conversation, user)}</span>
          </button>)}
          {!conversations.length && <p className="px-md py-xs font-body text-body-sm text-on-surface-variant">Your recent conversations will appear here.</p>}
        </div>
      </div>
    </div>
    <div className="flex items-center justify-between gap-sm border-t border-border bg-surface p-md">
      <Link href="/profile" className={`flex min-w-0 flex-1 items-center gap-md rounded p-xs transition-colors duration-state-change hover:bg-background ${selected==='profile'?'bg-muted':''}`}>
        <Avatar user={user} size={36} online={Boolean(user?.isOnline)} />
        <span className="min-w-0"><span className="block truncate font-title text-title-sm text-on-surface">{user?.name}</span><span className="block truncate font-label text-label-sm text-on-surface-variant">{user?.isOnline ? 'Online' : 'Available'}</span></span>
      </Link>
      <Link href="/settings" aria-label="Settings" className={`flex h-9 w-9 items-center justify-center rounded transition-colors duration-state-change hover:bg-muted hover:text-primary ${selected === 'settings' ? 'bg-muted text-primary' : 'text-on-surface-variant'}`}><span className="material-symbols-outlined text-[20px]">settings</span></Link>
    </div>
  </aside>;
}

function otherOnline(conversation,user){const person=conversation.participants?.find(item=>String(item._id)!==String(user?._id));return Boolean(person?.isOnline);}

function NavLink({ href, label, icon, active, filter }) {
  return <Link href={href} onClick={()=>window.dispatchEvent(new CustomEvent('chit-chat:navigate-filter',{detail:filter}))} className={`flex items-center justify-between rounded px-md py-sm font-label text-label-lg transition-colors duration-state-change ${active ? 'bg-muted text-on-muted' : 'text-on-surface-variant hover:bg-surface hover:text-on-surface'}`}>
    <span className="inline-flex items-center gap-md"><span className={`material-symbols-outlined text-[18px] ${active ? 'text-primary' : ''}`}>{icon}</span><span>{label}</span></span>
  </Link>;
}
