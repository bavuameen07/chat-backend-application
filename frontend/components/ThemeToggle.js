'use client';
import Link from 'next/link';
import { useTheme } from '../context/ThemeContext';

function nextTheme(current) {
  return current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light';
}

const meta = {
  light: { icon: 'light_mode', label: 'Light mode' },
  dark: { icon: 'dark_mode', label: 'Dark mode' },
  system: { icon: 'desktop_windows', label: 'System theme' },
};

export default function ThemeToggle({ compact = false, className = '' }) {
  const { preference, setTheme } = useTheme();
  const current = meta[preference] || meta.light;
  const upcoming = meta[nextTheme(preference)];
  function toggle() {
    const root = document.documentElement;
    root.classList.add('theme-transition');
    setTheme(nextTheme(preference));
    window.setTimeout(() => root.classList.remove('theme-transition'), 220);
  }
  return <button type="button" onClick={toggle} aria-label={`Theme: ${current.label}. Switch to ${upcoming.label}.`} title={`Theme: ${current.label}`} 
    className={`inline-flex items-center gap-xs rounded border border-border bg-surface text-on-surface-variant transition-all duration-150 hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${compact ? 'h-9 w-9 justify-center' : 'px-md py-sm'} ${className}`}>
    <span className="material-symbols-outlined text-[18px] transition-transform duration-200" aria-hidden="true">{current.icon}</span>
    {!compact && <span className="font-label text-label-md">{current.label}</span>}
  </button>;
}

export function ThemeQuickLinks() {
  return <Link href="/settings" className="inline-flex items-center gap-xs rounded border border-border bg-surface px-md py-sm font-label text-label-md text-on-surface-variant hover:bg-muted hover:text-primary">
    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span><span>Settings</span>
  </Link>;
}
