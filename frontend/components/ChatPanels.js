'use client';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import { api } from '../lib/api';
import { quickReactions } from '../lib/emojiData';

const idOf = value => String(value?._id || value || '');
export const otherParticipant = (conversation, user) => (conversation?.participants || []).find(person => idOf(person) !== idOf(user)) || conversation?.participants?.[0];
export const conversationTitle = (conversation, user) => conversation?.type === 'group' ? conversation.name : otherParticipant(conversation, user)?.name || 'Direct message';

export function ConversationColumn({ conversations, active, user, unread, filter, setFilter, query, setQuery, onSelect, onNew, mobileChat }) {
  const filtered = conversations.filter(conversation => {
    if (filter === 'groups' && conversation.type !== 'group') return false;
    if (filter === 'direct' && conversation.type !== 'direct') return false;
    if (filter === 'unread' && !unread.has(idOf(conversation))) return false;
    const search = query.trim().toLowerCase();
    return !search || conversationTitle(conversation, user).toLowerCase().includes(search) || conversation.lastMessage?.text?.toLowerCase().includes(search);
  });
  return <section aria-label="Conversations" className={`chat-list-view conversation-column flex shrink-0 flex-col border-r border-border bg-surface ${mobileChat ? 'mobile-hidden' : ''}`}>
    <header className="flex flex-col gap-md border-b border-border p-lg"><div className="flex items-center justify-between"><h1 className="font-headline text-headline-sm text-on-surface">Messages</h1><Link href="/chat/new" aria-label="New message" className="inline-flex h-9 w-9 items-center justify-center rounded bg-muted text-primary lg:hidden"><span className="material-symbols-outlined text-[18px]">edit_square</span></Link><button type="button" onClick={onNew} className="hidden items-center gap-xs rounded bg-muted px-sm py-xs font-label text-label-sm text-primary transition-colors hover:bg-primary hover:text-on-primary lg:inline-flex"><span className="material-symbols-outlined text-[17px]">group_add</span>New group</button></div>
      <label className="relative flex items-center"><span className="material-symbols-outlined pointer-events-none absolute left-md text-[18px] text-on-surface-variant">search</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search conversations..." aria-label="Search conversations" className="w-full rounded border border-border bg-background py-sm pl-2xl pr-md font-body text-body-sm text-on-surface placeholder:text-on-surface-variant transition-colors duration-state-change focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-muted"/></label>
      <div role="tablist" aria-label="Conversation filters" className="grid grid-cols-4 gap-xs rounded border border-border bg-muted p-xs">{[['all','All'],['unread','Unread'],['direct','Direct'],['groups','Groups']].map(([key,label])=><button key={key} role="tab" type="button" aria-selected={filter===key} onClick={()=>setFilter(key)} className={`rounded-sm py-xs font-label text-label-sm transition-colors duration-state-change ${filter===key?'bg-surface text-on-surface shadow-sm':'text-on-muted hover:text-primary'}`}>{label}{key==='unread'&&unread.size>0&&<span className="ml-1 tabular-nums">{unread.size}</span>}</button>)}</div>
    </header>
    <div className="flex-1 divide-y divide-border overflow-y-auto">
      {filtered.map(conversation => <ConversationRow key={conversation._id} conversation={conversation} user={user} active={String(conversation._id)===String(active?._id)} unread={unread.has(idOf(conversation))} onClick={()=>onSelect(conversation)}/>)}
      {!filtered.length&&<div className="px-lg py-3xl text-center"><span className="material-symbols-outlined text-[28px] text-on-surface-variant">forum</span><p className="mt-md font-title text-title-sm text-on-surface">{query?'No conversations found':'No conversations yet'}</p><p className="mt-xs font-body text-body-sm text-on-surface-variant">{query?'Try a different name or message.':'Start a conversation with someone in your workspace.'}</p>{!query&&<Link href="/chat/new" className="mt-lg inline-flex rounded bg-primary px-md py-sm font-label text-label-md text-on-primary hover:bg-deep-brand">New message</Link>}</div>}
    </div>
    <nav aria-label="Mobile navigation" className="chat-mobile-bottom-nav hidden items-center justify-around border-t border-border bg-surface px-sm py-xs">
      <Link href="/chat" className="flex min-h-11 flex-col items-center justify-center gap-0.5 px-sm text-primary"><span className="material-symbols-outlined text-[20px]">chat_bubble</span><span className="font-label text-[10px]">Chats</span></Link>
      <Link href="/chat/new" className="flex min-h-11 flex-col items-center justify-center gap-0.5 px-sm text-on-surface-variant"><span className="material-symbols-outlined text-[20px]">person_search</span><span className="font-label text-[10px]">People</span></Link>
      <Link href="/profile" className="flex min-h-11 flex-col items-center justify-center gap-0.5 px-sm text-on-surface-variant"><span className="material-symbols-outlined text-[20px]">account_circle</span><span className="font-label text-[10px]">Profile</span></Link>
      <Link href="/settings" className="flex min-h-11 flex-col items-center justify-center gap-0.5 px-sm text-on-surface-variant"><span className="material-symbols-outlined text-[20px]">settings</span><span className="font-label text-[10px]">Settings</span></Link>
    </nav>
  </section>;
}

function ConversationRow({ conversation, user, active, unread, onClick }) {
  const person = otherParticipant(conversation, user);
  const message = conversation.lastMessage;
  const preview = message?.isDeletedForEveryone ? 'Message deleted' : message?.text || 'Start a conversation';
  const senderName = conversation.type === 'group' && message?.sender ? `${message.sender.name || 'Member'}: ` : '';
  return <button type="button" onClick={onClick} className={`w-full border-l-2 px-lg py-md text-left transition-colors duration-state-change ${active?'border-primary bg-muted/75':'border-transparent hover:bg-background'}`}>
    <div className="flex min-w-0 items-start gap-md">
      {conversation.type==='group' ? <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-deep-brand font-title text-title-sm text-on-deep-brand">{(conversation.name||'G').split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span> : <Avatar user={person} size={44} online={Boolean(person?.isOnline)}/>}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="flex items-center justify-between gap-sm"><span className={`truncate font-title text-title-sm ${active?'text-deep-brand':'text-on-surface'}`}>{conversationTitle(conversation,user)}</span><span className={`shrink-0 font-mono text-mono-sm tabular-nums ${unread?'text-primary':'text-on-surface-variant'}`}>{conversationStamp(message?.createdAt || conversation.lastMessageAt)}</span></span><span className="flex items-center justify-between gap-sm"><span className={`truncate font-body text-body-sm ${unread?'font-medium text-on-surface':'text-on-surface-variant'}`}>{senderName}{preview}</span>{unread&&<i className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="New message"/>}</span></span>
    </div>
  </button>;
}

function conversationStamp(value) {
  if (!value) return '';
  const date = new Date(value); const now = new Date();
  if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  const yesterday = new Date(); yesterday.setDate(now.getDate()-1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], {weekday:'short'});
}

export function MessageFeed({ messages, user, group, contact, loading, hasMore, onLoadOlder, typing, onDelete, onReact, compact }) {
  let previousDay = '';
  return <div className={`flex min-h-0 flex-col gap-md ${compact?'p-md':'p-xl'}`}>
    {hasMore&&<div className="flex justify-center"><button type="button" onClick={onLoadOlder} className="rounded border border-border bg-surface px-md py-xs font-label text-label-sm text-on-surface-variant hover:bg-muted">Load earlier messages</button></div>}
    {loading&&messages.length===0&&<div className="flex flex-col gap-md"><div className="h-14 w-2/3 animate-pulse rounded-lg bg-surface"/><div className="h-14 w-1/2 animate-pulse self-end rounded-lg bg-muted"/><div className="h-14 w-3/5 animate-pulse rounded-lg bg-surface"/></div>}
    {!loading&&messages.length===0&&<div className="m-auto flex max-w-xs flex-col items-center gap-sm py-3xl text-center"><span className="material-symbols-outlined text-[32px] text-primary">forum</span><h2 className="font-title text-title-md text-on-surface">Start the conversation</h2><p className="font-body text-body-sm text-on-surface-variant">Your messages with {group?.name || 'this person'} will appear here.</p></div>}
    {messages.map(message=>{
      const mine=idOf(message.sender)===idOf(user); const sender=message.sender&&typeof message.sender==='object'?message.sender:null;
      const day=new Date(message.createdAt).toDateString(); const showDay=day!==previousDay; previousDay=day;
      return <div key={idOf(message)} className="contents">
        {showDay&&<div className="my-sm flex items-center justify-center"><span className="rounded-full border border-border bg-surface px-md py-xs font-label text-label-sm text-on-surface-variant">{dateLabel(message.createdAt)}</span></div>}
        <motion.div layout initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} className={`msg-arrive flex max-w-[82%] items-end gap-sm ${mine?'self-end':'self-start'}`}>
          {!mine&&group&&<Avatar user={sender} size={32}/>}
          {!mine&&!group&&<Avatar user={sender || contact} size={32}/>}
          <div className={`${mine?'rounded-br-xs bg-primary text-on-primary shadow-[0_2px_8px_rgba(79,70,229,0.18)]':'rounded-bl-xs border border-border bg-surface shadow-[0_1px_2px_rgba(17,24,39,0.03)]'} group relative rounded-lg px-lg py-md`}>
            {!mine&&group&&<p className="mb-xs font-label text-label-md text-deep-brand">{sender?.name||'Member'}</p>}
            <p className={`whitespace-pre-wrap break-words font-body text-body-md ${message.isDeletedForEveryone?'italic opacity-70':''}`}>{message.isDeletedForEveryone?'This message was deleted':message.text}</p>
            <div className={`mt-xs flex items-center justify-end gap-xs font-mono text-mono-sm tabular-nums ${mine?'text-white/80':'text-on-surface-variant'}`}><span>{new Date(message.createdAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</span>{mine&&<span className="material-symbols-outlined text-[15px] text-accent" aria-label={(message.readBy||[]).some(receipt=>idOf(receipt.user)!==idOf(user))?'Read':'Sent'}>{(message.readBy||[]).some(receipt=>idOf(receipt.user)!==idOf(user))?'done_all':'done'}</span>}</div>
            {!message.isDeletedForEveryone&&message.reactions?.length>0&&<ReactionPills reactions={message.reactions} user={user} onReact={emoji=>onReact(message,emoji)}/>}
            <div className="absolute -top-9 right-1 flex items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-md opacity-100 transition-opacity md:pointer-events-none md:opacity-0 md:group-hover:pointer-events-auto md:group-hover:opacity-100 md:group-focus-within:pointer-events-auto md:group-focus-within:opacity-100">
              {!message.isDeletedForEveryone&&<MessageReactionMenu message={message} onReact={onReact}/>}
              <button type="button" title="Delete for me" aria-label="Delete message for me" onClick={()=>onDelete(message,'me')} className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-error-container hover:text-error"><span className="material-symbols-outlined text-[17px]">delete</span></button>{mine&&!message.isDeletedForEveryone&&<button type="button" title="Delete for everyone" aria-label="Delete message for everyone" onClick={()=>onDelete(message,'everyone')} className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-error-container hover:text-error"><span className="material-symbols-outlined text-[17px]">delete_forever</span></button>}
            </div>
          </div>
        </motion.div>
      </div>;
    })}
    {typing&&<div className="flex items-center gap-sm pt-xs"><Avatar user={typing} size={32}/><div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-md py-sm">{[0,1,2].map(index=><i key={index} className="typing-dot h-1.5 w-1.5 rounded-full bg-primary/70"/>)}</div><span className="font-body text-body-sm text-on-surface-variant">{typing.name} is typing</span></div>}
  </div>;
}

function ReactionPills({ reactions, user, onReact }) {
  const groups = new Map();
  reactions.forEach(reaction => {
    const group = groups.get(reaction.emoji) || { emoji: reaction.emoji, users: [] };
    group.users.push(reaction.user);
    groups.set(reaction.emoji, group);
  });
  return <div role="group" className="mt-sm flex flex-wrap justify-end gap-xs" aria-label="Message reactions">
    {[...groups.values()].map(group => {
      const selected = group.users.some(person => idOf(person) === idOf(user));
      const names = group.users.map(person => person?.name || 'Member').join(', ');
      return <motion.button key={group.emoji} type="button" onClick={() => onReact(group.emoji)} title={`${names} reacted`} aria-label={`${group.emoji}, ${group.users.length} reaction${group.users.length === 1 ? '' : 's'}${selected ? ', you reacted' : ''}. Toggle reaction.`} aria-pressed={selected} whileTap={{ scale: 0.86 }} className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-sm shadow-sm transition-colors ${selected ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/20' : 'border-border bg-surface text-on-surface hover:border-primary/50 hover:bg-muted'}`}>
        <span>{group.emoji}</span><span className="font-label text-[11px] tabular-nums">{group.users.length}</span>
      </motion.button>;
    })}
  </div>;
}

function MessageReactionMenu({ message, onReact }) {
  const [open, setOpen] = useState(false);
  return <div className="relative">
    <button type="button" title="Add a reaction" aria-label="Add a reaction" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)} className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-muted hover:text-primary"><span className="material-symbols-outlined text-[18px]">add_reaction</span></button>
    <AnimatePresence>{open&&<motion.div role="menu" aria-label="Quick reactions" initial={{opacity:0,y:5,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:4,scale:.97}} transition={{duration:.12}} className="absolute right-0 top-full z-30 mt-2 flex gap-1 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
      {quickReactions.map(emoji=><motion.button key={emoji} role="menuitem" type="button" onClick={()=>{onReact(message,emoji);setOpen(false);}} aria-label={`React with ${emoji}`} whileHover={{scale:1.15}} whileTap={{scale:.88}} className="flex h-9 w-9 items-center justify-center rounded-lg text-xl transition-colors hover:bg-muted">{emoji}</motion.button>)}
    </motion.div>}</AnimatePresence>
  </div>;
}

function dateLabel(value) {
  const date=new Date(value); const today=new Date(); if(date.toDateString()===today.toDateString())return 'Today';
  const yesterday=new Date();yesterday.setDate(today.getDate()-1);if(date.toDateString()===yesterday.toDateString())return 'Yesterday';
  return date.toLocaleDateString([], {month:'long',day:'numeric'});
}

export function ConversationInfo({ conversation, user, contact, isAdmin, onLeave, onRemove, onAdd }) {
  const group=conversation?.type==='group';
  return <aside aria-label={group?'Group information':'Conversation information'} className={`info-drawer absolute inset-y-0 right-0 z-20 flex shrink-0 flex-col gap-xl overflow-y-auto border-l border-border bg-surface p-xl md:relative md:z-auto ${group?'md:w-[280px]':'md:w-[260px]'} w-[min(88vw,300px)] shadow-[0_12px_32px_rgba(23,37,84,0.08)] md:shadow-none`}>
    <div className="flex flex-col items-center gap-sm text-center">
      {group?<span className="flex h-16 w-16 items-center justify-center rounded-full bg-deep-brand font-headline text-headline-md text-on-deep-brand">{(conversation.name||'G').split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span>:<Avatar user={contact} size={64} online={contact?.isOnline}/>}
      <div><h2 className="font-title text-title-md text-on-surface">{group?conversation.name:contact?.name}</h2>{group?<p className="mt-xs font-body text-body-sm text-on-surface-variant">{conversation.participants?.length||0} members</p>:<p className="mt-xs font-body text-body-sm text-on-surface-variant">{contact?.bio||'CHIT CHAT member'}</p>}</div>
      {!group&&<span className="inline-flex items-center gap-xs rounded-full bg-success-container px-md py-xs font-label text-label-sm text-on-success-container"><span className={`h-2 w-2 rounded-full ${contact?.isOnline?'bg-success':'bg-slate-400'}`}/>{contact?.isOnline?'Online':'Offline'}</span>}
    </div>
    {group?<div className="flex flex-col gap-md border-t border-border pt-lg"><div className="flex items-center justify-between"><span className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">Members ({conversation.participants?.length||0})</span></div>
      <ul className="flex flex-col gap-md">{(conversation.participants||[]).map(person=>{const admin=(conversation.admins||[]).some(member=>idOf(member)===idOf(person));return <li key={idOf(person)} className="flex items-center gap-md"><Avatar user={person} size={36} online={person.isOnline}/><span className="min-w-0 flex-1"><span className="block truncate font-title text-title-sm text-on-surface">{person.name}{idOf(person)===idOf(user)?' (You)':''}</span><span className="block font-label text-label-sm text-on-surface-variant">{admin?'Admin':'Member'}</span></span>{isAdmin&&idOf(person)!==idOf(user)&&<button type="button" title={`Remove ${person.name}`} onClick={()=>onRemove(person)} className="flex h-8 w-8 items-center justify-center rounded text-on-surface-variant hover:bg-error-container hover:text-error"><span className="material-symbols-outlined text-[18px]">person_remove</span></button>}</li>;})}</ul>
      {isAdmin&&<MemberSearch participants={conversation.participants||[]} onAdd={onAdd}/>}
      <button type="button" onClick={onLeave} className="mt-sm inline-flex items-center gap-xs rounded border border-error-container bg-error-container px-md py-sm font-label text-label-md text-on-error-container hover:bg-error hover:text-on-error"><span className="material-symbols-outlined text-[18px]">logout</span>Leave group</button>
    </div>:<div className="flex flex-col gap-lg border-t border-border pt-lg"><p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">Details</p><div className="flex flex-col gap-xs"><span className="font-label text-label-sm text-on-surface-variant">Email</span><span className="break-all font-body text-body-sm text-on-surface">{contact?.email||'â€”'}</span></div>{contact?.bio&&<div className="flex flex-col gap-xs"><span className="font-label text-label-sm text-on-surface-variant">About</span><span className="font-body text-body-sm text-on-surface">{contact.bio}</span></div>}</div>}
  </aside>;
}

function MemberSearch({ participants, onAdd }) {
  const [query,setQuery]=useState(''); const [people,setPeople]=useState([]);
  useEffect(()=>{if(!query.trim()){setPeople([]);return;}const timer=setTimeout(()=>api(`/auth/users?q=${encodeURIComponent(query.trim())}&limit=8`).then(response=>setPeople(response.data.users||[])).catch(()=>setPeople([])),220);return()=>clearTimeout(timer);},[query]);
  const current=new Set(participants.map(person=>idOf(person)));
  return <div className="flex flex-col gap-xs"><label className="relative"><span className="material-symbols-outlined pointer-events-none absolute left-sm top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">person_add</span><input aria-label="Find a group member to add" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Add a member" className="w-full rounded border border-border bg-[rgb(var(--color-input))] py-sm pl-2xl pr-sm font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"/></label>{people.filter(person=>!current.has(idOf(person))).map(person=><button key={idOf(person)} type="button" onClick={()=>{onAdd(person);setQuery('');setPeople([]);}} className="flex items-center gap-sm rounded px-xs py-xs text-left hover:bg-background"><Avatar user={person} size={28}/><span className="flex-1 truncate font-label text-label-sm text-on-surface">{person.name}</span><span className="material-symbols-outlined text-[18px] text-primary">add</span></button>)}</div>;
}

export function GroupDialog({ open, onClose, onCreate, name, setName, selected, setSelected, busy }) {
  const [query,setQuery]=useState(''); const [people,setPeople]=useState([]);
  useEffect(()=>{if(!open||!query.trim()){setPeople([]);return;}const timer=setTimeout(()=>api(`/auth/users?q=${encodeURIComponent(query.trim())}&limit=12`).then(response=>setPeople(response.data.users||[])).catch(()=>setPeople([])),220);return()=>clearTimeout(timer);},[query,open]);
  if(!open)return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-md" onMouseDown={event=>event.target===event.currentTarget&&onClose()}><AnimatePresence><motion.form onSubmit={onCreate} initial={{opacity:0,y:8,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}} className="flex max-h-[90vh] w-full max-w-lg flex-col gap-lg overflow-y-auto rounded-lg border border-border bg-surface p-xl shadow-[0_12px_32px_rgba(23,37,84,0.12)]">
    <header className="flex items-start justify-between"><div><p className="font-label text-label-sm uppercase tracking-wider text-primary">New group</p><h2 className="mt-xs font-headline text-headline-md text-on-surface">Create a group conversation</h2></div><button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded text-on-surface-variant hover:bg-muted"><span className="material-symbols-outlined">close</span></button></header>
    <label className="flex flex-col gap-xs font-label text-label-md text-on-surface">Group name<input value={name} onChange={event=>setName(event.target.value)} minLength={2} maxLength={80} required placeholder="Project team" className="rounded border border-border bg-[rgb(var(--color-input))] px-md py-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-muted"/></label>
    <label className="flex flex-col gap-xs font-label text-label-md text-on-surface">Find people<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search by name or email" className="rounded border border-border bg-[rgb(var(--color-input))] px-md py-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-muted"/></label>
    {people.map(person=>{const checked=selected.some(item=>idOf(item)===idOf(person));return <button key={idOf(person)} type="button" onClick={()=>setSelected(items=>checked?items.filter(item=>idOf(item)!==idOf(person)):[...items,person])} className="flex items-center gap-md rounded px-sm py-sm text-left hover:bg-background"><Avatar user={person} size={36} online={person.isOnline}/><span className="min-w-0 flex-1"><span className="block truncate font-title text-title-sm">{person.name}</span><span className="block truncate font-body text-body-sm text-on-surface-variant">{person.email}</span></span><span className="material-symbols-outlined text-primary">{checked?'check_circle':'radio_button_unchecked'}</span></button>;})}
    <p className="border-t border-border pt-md font-body text-body-sm text-on-surface-variant">{selected.length} {selected.length===1?'person':'people'} selected Â· youâ€™ll be added as group admin.</p>
    <button disabled={busy||selected.length===0||name.trim().length<2} className="inline-flex items-center justify-center gap-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary hover:bg-deep-brand disabled:opacity-50">{busy?'Creatingâ€¦':'Create group'}<span className="material-symbols-outlined text-[18px]">arrow_forward</span></button>
  </motion.form></AnimatePresence></div>;
}



