'use client';
import { motion } from 'framer-motion';
import BrandLink from './BrandLink';
import { AUTH_ILLUSTRATION } from '../lib/stitchAssets';
import ThemeToggle from './ThemeToggle';

export default function AuthShell({ children, register = false }) {
  return <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
    <aside className="flex min-h-[390px] flex-col justify-between gap-2xl bg-deep-brand p-xl text-on-deep-brand md:p-3xl lg:col-span-6 lg:min-h-screen">
      <div className="flex items-center justify-between gap-md"><BrandLink size={32} textClass="text-title-lg text-on-deep-brand"/><span className="font-label text-label-md text-on-deep-brand/70">{register ? 'New Workspace' : 'Messaging Platform'}</span></div>
      <div className="flex max-w-md flex-col gap-lg"><h1 className="text-balance font-display text-display-md-mobile text-on-deep-brand md:text-display-md">{register ? 'Every conversation starts something.' : 'Good conversations. Better connections.'}</h1><p className="text-pretty font-body text-body-lg text-on-deep-brand/80">{register ? 'Create your profile in under a minute and connect with teammates, friends, and groups in one calm space.' : 'Pick up right where you left off with fast, focused messaging across your team and closest contacts.'}</p><div className="mt-md overflow-hidden rounded-lg border border-on-deep-brand/15 bg-muted/10"><img src={AUTH_ILLUSTRATION} alt="Abstract overlapping message bubbles illustration" className="h-56 w-full object-cover"/></div></div>
      <p className="font-body text-body-sm text-on-deep-brand/60">{register ? 'Free for individuals & small teams · No credit card required' : 'Encrypted transport · Real-time sync across desktop & mobile'}</p>
    </aside>
    <main className="flex items-center justify-center bg-background p-lg md:p-3xl lg:col-span-6">
      <div className="flex w-full max-w-md flex-col gap-md">
        <div className="flex justify-end"><ThemeToggle compact /></div>
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }} className="flex w-full flex-col gap-xl rounded-lg border border-border bg-surface p-xl shadow-[0_8px_28px_rgba(17,24,39,0.04)] md:p-2xl">{children}</motion.div>
      </div>
    </main>
  </div>;
}
