'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { allEmojis, emojiCategories } from '../lib/emojiData';

const STORAGE_KEY = 'chit-chat-emoji-usage';
const specialTabs = [
  { id: 'recent', label: 'Recently used', icon: 'history' },
  { id: 'frequent', label: 'Frequently used', icon: 'trending_up' },
];

function readUsage() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export default function EmojiPicker({ onSelect, onClose }) {
  const pickerRef = useRef(null);
  const [activeTab, setActiveTab] = useState('recent');
  const [search, setSearch] = useState('');
  const [usage, setUsage] = useState({});

  useEffect(() => setUsage(readUsage()), []);
  useEffect(() => {
    const onPointerDown = event => {
      if (pickerRef.current?.contains(event.target) || event.target.closest?.('[data-emoji-picker-toggle]')) return;
      onClose();
    };
    const onKeyDown = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const emojis = useMemo(() => {
    if (search.trim()) {
      const term = search.trim().toLocaleLowerCase();
      return allEmojis.filter(item => item.name.includes(term) || item.emoji.includes(term));
    }
    if (activeTab === 'recent') {
      return Object.entries(usage).sort((a, b) => b[1].lastUsed - a[1].lastUsed).slice(0, 36).map(([emoji]) => allEmojis.find(item => item.emoji === emoji)).filter(Boolean);
    }
    if (activeTab === 'frequent') {
      return Object.entries(usage).sort((a, b) => b[1].count - a[1].count || b[1].lastUsed - a[1].lastUsed).slice(0, 36).map(([emoji]) => allEmojis.find(item => item.emoji === emoji)).filter(Boolean);
    }
    return emojiCategories.find(category => category.id === activeTab)?.emojis || [];
  }, [activeTab, search, usage]);

  function selectEmoji(item) {
    const next = { ...usage, [item.emoji]: { count: (usage[item.emoji]?.count || 0) + 1, lastUsed: Date.now() } };
    setUsage(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage may be unavailable */ }
    onSelect(item.emoji);
  }

  return <motion.section
      ref={pickerRef}
      role="dialog"
      aria-label="Emoji picker"
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="emoji-picker-panel absolute bottom-full left-0 z-40 mb-3 flex max-h-[min(430px,58dvh)] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-border bg-surface text-on-surface shadow-[0_18px_48px_rgba(15,23,42,0.2)] sm:w-[360px]"
    >
      <header className="flex items-center justify-between border-b border-border px-md py-sm">
        <div><p className="font-title text-title-sm">Choose an emoji</p><p className="font-body text-[11px] text-on-surface-variant">Search or browse by category</p></div>
        <button type="button" onClick={onClose} aria-label="Close emoji picker" className="flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-muted hover:text-on-surface"><span className="material-symbols-outlined text-[19px]">close</span></button>
      </header>
      <label className="relative mx-md mt-md flex shrink-0 items-center">
        <span className="material-symbols-outlined pointer-events-none absolute left-sm text-[18px] text-on-surface-variant">search</span>
        <input autoComplete="off" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search emojis" aria-label="Search emojis" className="w-full rounded-lg border border-border bg-background py-sm pl-2xl pr-md font-body text-body-sm text-on-surface placeholder:text-on-surface-variant outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
      </label>
      <nav aria-label="Emoji categories" className="mt-sm flex shrink-0 gap-1 overflow-x-auto border-b border-border px-sm pb-sm [scrollbar-width:none]">
        {specialTabs.map(tab => <CategoryButton key={tab.id} tab={tab} active={activeTab === tab.id && !search} onClick={() => { setSearch(''); setActiveTab(tab.id); }} />)}
        {emojiCategories.map(category => <CategoryButton key={category.id} tab={category} active={activeTab === category.id && !search} onClick={() => { setSearch(''); setActiveTab(category.id); }} />)}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto p-sm">
        <p className="mb-xs px-xs font-label text-[10px] uppercase tracking-[0.12em] text-on-surface-variant">{search ? 'Search results' : activeTab === 'recent' ? 'Recently used' : activeTab === 'frequent' ? 'Frequently used' : emojiCategories.find(item => item.id === activeTab)?.label}</p>
        {emojis.length ? <div className="grid grid-cols-8 gap-1">
          {emojis.map((item, index) => <motion.button key={`${item.emoji}-${index}`} type="button" title={item.name} aria-label={`${item.name}, ${item.emoji}`} onClick={() => selectEmoji(item)} whileHover={{ scale: 1.13 }} whileTap={{ scale: 0.9 }} className="flex aspect-square min-h-9 items-center justify-center rounded-lg text-[23px] transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{item.emoji}</motion.button>)}
        </div> : <div className="flex min-h-32 flex-col items-center justify-center gap-xs px-md text-center"><span className="text-3xl">{search ? '🔎' : '✨'}</span><p className="font-label text-label-sm text-on-surface">{search ? 'No matching emojis' : 'Your emoji history will appear here'}</p><p className="font-body text-[11px] text-on-surface-variant">{search ? 'Try another name or keyword.' : 'Pick an emoji to start your collection.'}</p></div>}
      </div>
      <footer className="border-t border-border px-md py-xs font-body text-[10px] text-on-surface-variant">Emoji preferences are saved on this device</footer>
    </motion.section>;
}

function CategoryButton({ tab, active, onClick }) {
  return <button type="button" onClick={onClick} aria-label={tab.label} title={tab.label} aria-pressed={active} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${active ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-muted hover:text-on-surface'}`}>
    <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
  </button>;
}
