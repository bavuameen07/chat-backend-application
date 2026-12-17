'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ConversationColumn, ConversationInfo, conversationTitle, MessageFeed, otherParticipant, GroupDialog } from '../../components/ChatPanels';
import Avatar from '../../components/Avatar';
import WorkspaceSidebar from '../../components/WorkspaceSidebar';
import EmojiPicker from '../../components/EmojiPicker';
import { api, getToken, json } from '../../lib/api';
import { createSocket } from '../../lib/socket';
import { getPreferences, notifyIncomingMessage } from '../../lib/preferences';
import { useAuth } from '../../context/AuthContext';

const idOf = value => String(value?._id || value || '');
const socketDebug = (event, details = {}) => {
  if (process.env.NODE_ENV !== 'production') console.debug(`[chat:socket] ${event}`, details);
};

export default function ChatPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(() => new Set());
  const [filter, setFilter] = useState('all');
  const [conversationQuery, setConversationQuery] = useState('');
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [typing, setTyping] = useState(null);
  const [socketStatus, setSocketStatus] = useState('connecting');
  const [mobileChat, setMobileChat] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [text, setText] = useState('');
  const [compact, setCompact] = useState(false);
  const [groupDialog, setGroupDialog] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupMembers, setGroupMembers] = useState([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [messageError, setMessageError] = useState('');
  const inputRef = useRef(null);
  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const conversationsRef = useRef([]);
  const joinedRoomsRef = useRef(new Set());
  const pendingJoinsRef = useRef(new Map());
  const incomingMessageRef = useRef(null);
  const reactionUpdateRef = useRef(null);
  const hasConnectedRef = useRef(false);
  const tailRef = useRef(null);
  const listRef = useRef(null);
  const typingTimer = useRef(null);
  const pendingConversation = useRef('');

  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { conversationsRef.current = conversations; }, [conversations]);
  useEffect(() => { setCompact(getPreferences().compactMessages); const update=event=>setCompact(Boolean(event.detail?.compactMessages)); window.addEventListener('chit-chat:preferences',update); return()=>window.removeEventListener('chit-chat:preferences',update); }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilter(['all','direct','groups','unread'].includes(params.get('filter')) ? params.get('filter') : 'all');
    pendingConversation.current = params.get('conversationId') || '';
    const onFilter = event => setFilter(event.detail || 'all');
    const onOpen = event => { const conversation = conversationsRef.current.find(item => idOf(item) === String(event.detail)); if (conversation) openConversation(conversation); else pendingConversation.current = String(event.detail || ''); };
    window.addEventListener('chit-chat:navigate-filter',onFilter); window.addEventListener('chit-chat:open-conversation',onOpen);
    return()=>{window.removeEventListener('chit-chat:navigate-filter',onFilter);window.removeEventListener('chit-chat:open-conversation',onOpen);};
  }, []);

  const joinConversation = useCallback((conversationId, reason) => {
    const id = String(conversationId || '');
    const socket = socketRef.current;
    if (!id || !socket?.connected || joinedRoomsRef.current.has(id) || pendingJoinsRef.current.has(id)) return;
    const request = Symbol();
    pendingJoinsRef.current.set(id, request);
    socketDebug('room:join:requested', { reason });
    socket.timeout(8000).emit('conversation:join', { conversationId: id }, (timeoutError, ack) => {
      if (pendingJoinsRef.current.get(id) !== request) return;
      pendingJoinsRef.current.delete(id);
      if (timeoutError) {
        socketDebug('room:join:ack-timeout', { reason });
        if (idOf(activeRef.current) === id) toast.error('Realtime connection could not join this conversation. It will retry after reconnecting.');
        return;
      }
      if (!ack?.success) {
        socketDebug('room:join:rejected', { reason, code: ack?.code || 'UNKNOWN' });
        return;
      }
      joinedRoomsRef.current.add(id);
      socketDebug('room:join:acknowledged', { reason });
    });
  }, []);
  const joinLoadedConversations = useCallback(reason => {
    const roomIds = new Set(conversationsRef.current.map(item => idOf(item)));
    if (activeRef.current) roomIds.add(idOf(activeRef.current));
    roomIds.forEach(conversationId => joinConversation(conversationId, reason));
  }, [joinConversation]);

  const loadConversations = useCallback(async () => {
    try {
      const response = await api('/conversations');
      const items = response.data.conversations || [];
      conversationsRef.current = items;
      setConversations(items);
      items.forEach(conversation => joinConversation(idOf(conversation), 'conversations-loaded'));
      return items;
    }
    catch (error) { toast.error(error.message); return []; }
  }, [joinConversation]);
  const openConversation = useCallback(async conversation => {
    setActive(conversation); activeRef.current = conversation;
    setUnread(previous => { const next = new Set(previous); next.delete(idOf(conversation)); return next; });
    setMobileChat(true); setInfoOpen(conversation.type === 'group'); setMessages([]); setCursor(null); setHasMore(false); setTyping(null); setMessageError('');
    joinConversation(idOf(conversation), 'conversation-opened');
    socketRef.current?.emit('message:read', { conversationId: idOf(conversation) });
    setLoadingMessages(true);
    try {
      const response = await api(`/conversations/${idOf(conversation)}/messages?limit=30`);
      if (idOf(activeRef.current) !== idOf(conversation)) return;
      const history = response.data.messages || [];
      setMessages(previous => { const combined = new Map([...history,...previous].map(message => [idOf(message),message])); return [...combined.values()].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)); });
      setCursor(response.meta?.nextCursor || null); setHasMore(Boolean(response.meta?.hasMore));
    } catch (error) { toast.error(error.message); }
    finally { setLoadingMessages(false); }
  }, [joinConversation]);

  useEffect(() => {
    if (!ready) return;
    if (!user) { router.replace('/login'); return; }
    loadConversations();
  }, [ready,user,router,loadConversations]);
  useEffect(() => {
    const wanted = pendingConversation.current;
    if (wanted && conversations.length) {
      const conversation = conversations.find(item => idOf(item) === wanted);
      if (conversation) { pendingConversation.current=''; openConversation(conversation); }
    }
  }, [conversations,openConversation]);

  useEffect(() => {
    if (!user || !getToken()) return;
    const socket = createSocket(); socketRef.current = socket;
    if (!socket) { setSocketStatus('disconnected'); return; }
    const connect = () => {
      setSocketStatus('connected');
      const reconnected = hasConnectedRef.current;
      hasConnectedRef.current = true;
      socketDebug('connected', { reconnected });
      joinLoadedConversations(reconnected ? 'socket-reconnected' : 'socket-connected');
    };
    const reconnecting = error => { setSocketStatus('reconnecting'); socketDebug('connection:error', { message: error?.message || 'unknown' }); };
    const disconnected = reason => {
      setSocketStatus('disconnected');
      joinedRoomsRef.current.clear();
      pendingJoinsRef.current.clear();
      socketDebug('disconnected', { reason });
    };
    const incoming = ({conversationId,message} = {}) => {
      if (!message) return;
      const id = String(conversationId || idOf(message.conversation));
      socketDebug('message:new:received');
      const applyMessage = conversation => {
        if (conversation) setConversations(previous => {
          const current = previous.find(item => idOf(item) === id) || conversation;
          return [{...current,lastMessage:message,lastMessageAt:message.createdAt},...previous.filter(item=>idOf(item)!==id)];
        });
        if (idOf(activeRef.current) === id) {
          setMessages(previous => previous.some(item=>idOf(item)===idOf(message))?previous:[...previous,message].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt)));
        } else if (idOf(message.sender) !== idOf(user)) {
          setUnread(previous=>new Set(previous).add(id));
          if (conversation) notifyIncomingMessage({title:conversationTitle(conversation,user),message});
        }
      };
      const conversation = conversationsRef.current.find(item => idOf(item) === id)
        || (idOf(activeRef.current) === id ? activeRef.current : null);
      if (conversation) applyMessage(conversation);
      else loadConversations().then(items => {
        const loadedConversation = items.find(item => idOf(item) === id);
        if (loadedConversation) applyMessage(loadedConversation);
        else socketDebug('message:conversation-not-in-list');
      });
    };
    incomingMessageRef.current = incoming;
    const applyReactionUpdate = payload => {
      if (!payload?.messageId || !Array.isArray(payload.reactions)) return;
      const messageId = String(payload.messageId);
      if (idOf(activeRef.current) === String(payload.conversationId)) {
        setMessages(previous => previous.map(message => idOf(message) === messageId ? { ...message, reactions: payload.reactions } : message));
      }
    };
    reactionUpdateRef.current = applyReactionUpdate;
    const onTyping = payload => { if (idOf(activeRef.current)===String(payload.conversationId)&&idOf(payload.user)!==idOf(user)) setTyping(payload.user); };
    const offTyping = payload => { if (idOf(activeRef.current)===String(payload.conversationId)) setTyping(null); };
    const presence = ({userId,isOnline,lastSeen}) => setConversations(previous=>previous.map(conversation=>({...conversation,participants:(conversation.participants||[]).map(person=>idOf(person)===String(userId)?{...person,isOnline,lastSeen}:person)})));
    const read = ({conversationId,userId:reader,readAt}) => { if(idOf(activeRef.current)===String(conversationId)) setMessages(previous=>previous.map(message=>idOf(message.sender)===idOf(user)?{...message,readBy:[...(message.readBy||[]).filter(item=>idOf(item.user)!==String(reader)),{user:reader,readAt}]}:message)); };
    const deleted = ({messageId,conversationId}) => { if(idOf(activeRef.current)===String(conversationId)) setMessages(previous=>previous.map(message=>idOf(message)===String(messageId)?{...message,isDeletedForEveryone:true,text:''}:message)); };
    const socketError = payload => { socketDebug('server:error'); toast.error(payload?.message || 'Realtime action failed'); };
    socket.on('connect',connect); socket.on('connect_error',reconnecting); socket.on('disconnect',disconnected); socket.on('message:new',incoming); socket.on('message:reaction:updated',applyReactionUpdate); socket.on('typing:start',onTyping); socket.on('typing:stop',offTyping); socket.on('user:presence',presence); socket.on('message:read',read); socket.on('message:deleted',deleted); socket.on('message:error',socketError); socket.on('conversation:error',socketError);
    if(socket.connected)connect();
    return()=>{socket.off('connect',connect);socket.off('connect_error',reconnecting);socket.off('disconnect',disconnected);socket.off('message:new',incoming);socket.off('message:reaction:updated',applyReactionUpdate);socket.off('typing:start',onTyping);socket.off('typing:stop',offTyping);socket.off('user:presence',presence);socket.off('message:read',read);socket.off('message:deleted',deleted);socket.off('message:error',socketError);socket.off('conversation:error',socketError);socket.disconnect();socketRef.current=null;joinedRoomsRef.current.clear();pendingJoinsRef.current.clear();incomingMessageRef.current=null;reactionUpdateRef.current=null;clearTimeout(typingTimer.current);};
  },[user,loadConversations,joinLoadedConversations]);

  useEffect(() => { if(messages.length) tailRef.current?.scrollIntoView({behavior:'smooth',block:'end'}); },[messages.length,active]);
  async function sendMessage(event) {
    event?.preventDefault(); const value=text.trim(); if(!value||!active) return;
    setText(''); setMessageError(''); setShowEmoji(false); socketRef.current?.emit('typing:stop',{conversationId:idOf(active)});
    if(socketRef.current?.connected) {
      const clientMessageId=globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      socketDebug('message:send:requested');
      socketRef.current.timeout(10000).emit('message:send',{conversationId:idOf(active),text:value,clientMessageId},(timeoutError,ack)=>{
        if(timeoutError) { socketDebug('message:send:ack-timeout'); setText(value); setMessageError('Message delivery could not be confirmed. Please check the conversation before retrying.'); return; }
        if(!ack?.success) { socketDebug('message:send:rejected',{code:ack?.code||'UNKNOWN'}); setText(value); setMessageError(ack?.message||'Message could not be sent.'); return; }
        socketDebug('message:send:acknowledged');
        if(ack.data) incomingMessageRef.current?.(ack.data);
      });
    } else {
      try { const response=await api(`/conversations/${idOf(active)}/messages`,json('POST',{text:value})); const message=response.data.message; incomingMessageRef.current?.({conversationId:idOf(active),message}); }
      catch(error){setText(value);setMessageError(error.message);}
    }
  }
  async function toggleReaction(message, emoji) {
    const exists = (message.reactions || []).some(reaction => reaction.emoji === emoji && idOf(reaction.user) === idOf(user));
    const action = exists ? 'remove' : 'add';
    const payload = { messageId: idOf(message), emoji };
    if (socketRef.current?.connected) {
      socketRef.current.timeout(8000).emit(`message:reaction:${action}`, payload, (timeoutError, ack) => {
        if (timeoutError) { toast.error('Reaction could not be confirmed. Please try again.'); return; }
        if (!ack?.success) return;
        reactionUpdateRef.current?.(ack.data);
      });
      return;
    }
    try {
      const response = await api(`/messages/${idOf(message)}/reactions`, json('PUT', { ...payload, action }));
      reactionUpdateRef.current?.(response.data);
    } catch (error) { toast.error(error.message); }
  }
  function insertEmoji(emoji) {
    const input = inputRef.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? text.length;
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`;
    changeText(next);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  }
  function changeText(value) { setText(value); if(!active)return; socketRef.current?.emit('typing:start',{conversationId:idOf(active)}); clearTimeout(typingTimer.current); typingTimer.current=setTimeout(()=>socketRef.current?.emit('typing:stop',{conversationId:idOf(active)}),1400); }
  async function loadOlder() {
    if(!active||!cursor||loadingMessages)return;
    const priorHeight=listRef.current?.scrollHeight||0; setLoadingMessages(true);
    try { const response=await api(`/conversations/${idOf(active)}/messages?limit=30&cursor=${encodeURIComponent(cursor)}`); setMessages(previous=>{const ids=new Set(previous.map(idOf));return [...(response.data.messages||[]).filter(item=>!ids.has(idOf(item))),...previous];});setCursor(response.meta?.nextCursor||null);setHasMore(Boolean(response.meta?.hasMore));requestAnimationFrame(()=>{if(listRef.current)listRef.current.scrollTop=listRef.current.scrollHeight-priorHeight;}); }
    catch(error){toast.error(error.message);} finally {setLoadingMessages(false);}
  }
  async function deleteMessage(message,mode) {
    try { await api(`/messages/${idOf(message)}?mode=${mode}`,{method:'DELETE'});setMessages(previous=>mode==='me'?previous.filter(item=>idOf(item)!==idOf(message)):previous.map(item=>idOf(item)===idOf(message)?{...item,text:'',isDeletedForEveryone:true}:item)); }
    catch(error){toast.error(error.message);}
  }
  async function createGroup(event) {
    event.preventDefault(); if(!groupMembers.length)return; setCreatingGroup(true);
    try { const response=await api('/conversations/group',json('POST',{name:groupName.trim(),participantIds:groupMembers.map(idOf)})); const conversation=response.data.conversation;setConversations(previous=>[conversation,...previous.filter(item=>idOf(item)!==idOf(conversation))]);setGroupDialog(false);setGroupName('');setGroupMembers([]);await openConversation(conversation);toast.success('Group conversation created'); }
    catch(error){toast.error(error.message);} finally {setCreatingGroup(false);}
  }
  async function addMember(person) {
    if(!active)return;
    try { const response=await api(`/conversations/${idOf(active)}/members/${idOf(person)}`,{method:'POST'});const updated=response.data.conversation;setActive(updated);activeRef.current=updated;setConversations(previous=>previous.map(item=>idOf(item)===idOf(updated)?updated:item));toast.success(`${person.name} added`); }
    catch(error){toast.error(error.message);}
  }
  async function removeMember(person) {
    if(!active)return;
    try { const response=await api(`/conversations/${idOf(active)}/members/${idOf(person)}`,{method:'DELETE'});const updated=response.data.conversation;setActive(updated);activeRef.current=updated;setConversations(previous=>previous.map(item=>idOf(item)===idOf(updated)?updated:item));toast.success('Member removed'); }
    catch(error){toast.error(error.message);}
  }
  async function leaveGroup() {
    if(!active)return;
    try { await api(`/conversations/${idOf(active)}/leave`,{method:'POST'});setConversations(previous=>previous.filter(item=>idOf(item)!==idOf(active)));setActive(null);activeRef.current=null;setMessages([]);setMobileChat(false);setInfoOpen(false);toast.success('You left the group'); }
    catch(error){toast.error(error.message);}
  }

  if(!ready||!user)return <main className="flex min-h-screen items-center justify-center bg-background font-body text-body-md text-on-surface-variant">Loading your conversationsâ€¦</main>;
  const contact=active&&otherParticipant(active,user);
  const isAdmin=active?.type==='group'&&(active.admins||[]).some(admin=>idOf(admin)===idOf(user));
  return <main className="chat-shell flex min-w-0 bg-surface">
    <WorkspaceSidebar user={user} conversations={conversations} activeConversation={active} selected={filter}/>
    <ConversationColumn conversations={conversations} active={active} user={user} unread={unread} filter={filter} setFilter={setFilter} query={conversationQuery} setQuery={setConversationQuery} onSelect={openConversation} onNew={()=>setGroupDialog(true)} mobileChat={mobileChat}/>
    <section className={`chat-thread-view relative min-w-0 flex-1 flex-col bg-background ${mobileChat?'':'mobile-hidden'}`}>
      <header className="flex h-16 shrink-0 items-center justify-between gap-md border-b border-border bg-surface px-xl">
        {active?<><div className="flex min-w-0 items-center gap-md">{mobileChat&&<button type="button" onClick={()=>setMobileChat(false)} aria-label="Back to conversations" className="-ml-sm flex h-11 w-11 shrink-0 items-center justify-center rounded text-on-surface-variant hover:bg-muted md:hidden"><span className="material-symbols-outlined">arrow_back</span></button>}{active.type==='group'?<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-deep-brand font-title text-title-sm text-on-deep-brand">{(active.name||'G').split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span>:<Avatar user={contact} size={40} online={Boolean(contact?.isOnline)}/>}<div className="min-w-0"><h2 className="truncate font-title text-title-md text-on-surface">{conversationTitle(active,user)}</h2><p className="truncate font-label text-label-sm text-on-surface-variant">{active.type==='group'?`${active.participants?.length||0} members`:contact?.isOnline?'Online':contact?.bio||'Offline'}</p></div></div><div className="flex items-center gap-xs"><span className={`hidden items-center gap-xs rounded-full px-sm py-xs font-label text-label-sm sm:inline-flex ${socketStatus==='connected'?'bg-success-container text-on-success-container':socketStatus==='reconnecting'?'bg-accent-container text-on-accent-container':'bg-error-container text-on-error-container'}`}><i className={`h-2 w-2 rounded-full ${socketStatus==='connected'?'bg-success':socketStatus==='reconnecting'?'bg-accent':'bg-error'}`}/>{socketStatus==='connected'?'Connected':socketStatus==='reconnecting'?'Reconnecting':'Disconnected'}</span><button type="button" disabled title="Message search is not supported by this workspace" aria-label="Search in conversation (unavailable)" className="flex h-9 w-9 items-center justify-center rounded text-on-surface-variant opacity-45"><span className="material-symbols-outlined text-[20px]">search</span></button><button type="button" onClick={()=>setInfoOpen(value=>!value)} aria-label="Conversation information" className={`flex h-9 w-9 items-center justify-center rounded transition-colors duration-state-change ${infoOpen?'bg-muted text-primary':'text-on-surface-variant hover:bg-muted hover:text-primary'}`}><span className="material-symbols-outlined text-[20px]">info</span></button></div></>:<div className="flex items-center gap-sm"><span className="material-symbols-outlined text-primary">forum</span><span className="font-label text-label-sm text-on-surface-variant">Your conversations</span></div>}
      </header>
      {active?<div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div ref={listRef} className="message-stream flex min-h-0 flex-1 flex-col overflow-y-auto"><MessageFeed messages={messages} user={user} group={active.type==='group'} contact={contact} loading={loadingMessages} hasMore={hasMore} onLoadOlder={loadOlder} typing={typing} onDelete={deleteMessage} onReact={toggleReaction} compact={compact}/><div ref={tailRef}/></div>
          <footer className="shrink-0 border-t border-border bg-surface p-lg"><form onSubmit={sendMessage} className="flex items-center gap-sm rounded-md border border-border bg-background px-md py-xs transition-colors duration-state-change focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-muted"><button data-emoji-picker-toggle type="button" onClick={()=>setShowEmoji(value=>!value)} aria-label="Insert emoji" aria-expanded={showEmoji} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded transition-colors duration-state-change ${showEmoji?'bg-muted text-primary':'text-on-surface-variant hover:text-primary'}`}><span className="material-symbols-outlined text-[20px]">sentiment_satisfied</span></button><textarea ref={inputRef} value={text} onChange={event=>changeText(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendMessage(event);}}} rows={1} placeholder={`Write a message to ${conversationTitle(active,user)}...`} aria-label="Message input" className="min-h-10 max-h-32 flex-1 resize-y border-0 bg-transparent py-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"/><button type="submit" disabled={!text.trim()} aria-label="Send message" className="inline-flex min-h-10 items-center justify-center gap-xs rounded bg-primary px-md py-sm font-label text-label-md text-on-primary transition-colors duration-state-change hover:bg-deep-brand disabled:cursor-not-allowed disabled:opacity-45"><span className="hidden sm:inline">Send</span><span className="material-symbols-outlined text-[16px]">send</span></button></form>
            {messageError&&<p role="alert" className="mt-xs font-body text-body-sm text-error">{messageError}</p>}
            <div className="relative flex items-center justify-between pt-xs"><span className="font-label text-[10px] text-on-surface-variant">Enter to send Â· Shift+Enter for a new line</span><span className="font-label text-[10px] text-on-surface-variant">{socketStatus==='connected'?'Live sync enabled':'Messages send when reconnected'}</span><AnimatePresence>{showEmoji&&<EmojiPicker onSelect={insertEmoji} onClose={()=>setShowEmoji(false)}/>}</AnimatePresence></div>
          </footer>
        </div>
        {infoOpen&&<ConversationInfo conversation={active} user={user} contact={contact} isAdmin={isAdmin} onLeave={leaveGroup} onRemove={removeMember} onAdd={addMember}/>}
      </div>:<div className="hidden flex-1 items-center justify-center p-xl md:flex"><div className="flex max-w-sm flex-col items-center gap-md text-center"><span className="material-symbols-outlined text-[44px] text-primary">forum</span><h2 className="font-headline text-headline-md text-on-surface">Good conversations start here.</h2><p className="font-body text-body-md text-on-surface-variant">Select a conversation or find someone new to talk to.</p><a href="/chat/new" className="mt-sm rounded bg-primary px-lg py-md font-label text-label-lg text-on-primary hover:bg-deep-brand">New conversation</a></div></div>}
    </section>
    <GroupDialog open={groupDialog} onClose={()=>setGroupDialog(false)} onCreate={createGroup} name={groupName} setName={setGroupName} selected={groupMembers} setSelected={setGroupMembers} busy={creatingGroup}/>
  </main>;
}


