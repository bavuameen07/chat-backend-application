import Link from 'next/link';
import BrandLink from '../components/BrandLink';
import ThemeToggle from '../components/ThemeToggle';
import { STITCH_AVATARS } from '../lib/stitchAssets';

export default function Home() {
  return <div className="min-h-screen flex flex-col bg-background font-body text-on-surface">
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-lg px-lg md:px-xl">
        <BrandLink size={32} textClass="text-title-lg" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"/>
        <nav aria-label="Primary navigation" className="hidden items-center gap-2xl md:flex">
          <a href="#features" className="font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:text-on-surface">Features</a>
          <a href="#about" className="font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:text-on-surface">About</a>
        </nav>
        <div className="flex items-center gap-md">
          <ThemeToggle compact />
          <Link href="/login" className="hidden rounded px-md py-sm font-label text-label-lg text-on-surface transition-colors duration-state-change hover:text-primary sm:inline-flex">Sign In</Link>
          <Link href="/register" className="inline-flex items-center justify-center rounded bg-primary px-lg py-sm font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-deep-brand">Get Started</Link>
        </div>
      </div>
    </header>

    <main id="top" className="flex-1">
      <section className="overflow-hidden py-3xl md:py-4xl">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-2xl px-lg lg:grid-cols-12 lg:gap-3xl md:px-xl">
          <div className="flex flex-col gap-xl lg:col-span-6">
            <div className="inline-flex self-start items-center gap-sm rounded-full border border-border bg-muted px-md py-xs">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true"/><span className="font-label text-label-md text-on-muted">Good conversations. Better connections.</span>
            </div>
            <h1 className="text-balance font-display text-display-lg-mobile text-deep-brand md:text-display-lg">Every conversation starts something.</h1>
            <p className="max-w-prose text-pretty font-body text-body-lg text-on-surface-variant">A better place to connect, share ideas, and stay close to the people who matter.</p>
            <div className="flex flex-wrap items-center gap-md pt-xs">
              <Link href="/register" className="inline-flex items-center justify-center gap-sm rounded bg-primary px-xl py-md font-label text-label-lg text-on-primary shadow-[0_8px_20px_rgba(79,70,229,0.22)] transition-colors duration-state-change hover:bg-deep-brand">Get Started<span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span></Link>
              <a href="#features" className="inline-flex items-center justify-center rounded border border-border bg-surface px-xl py-md font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-muted hover:text-on-muted">Explore Features</a>
            </div>
            <div className="flex items-center gap-lg pt-sm">
              <div className="flex -space-x-2.5">{['Elena Vance','Marcus Chen','Aria Sato','Devon Brooks'].map(name => <img key={name} src={STITCH_AVATARS[name]} alt={name} className="h-9 w-9 rounded-full object-cover ring-2 ring-surface"/>)}</div>
              <p className="font-body text-body-sm text-on-surface-variant">Trusted by 12,000+ modern teams &amp; studios</p>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div className="relative rounded-xl border border-border bg-muted/60 p-lg shadow-[0_24px_60px_rgba(23,37,84,0.08)] md:p-xl" style={{ transform: 'perspective(1200px) rotateY(-4deg) rotateX(2deg)' }}>
              <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-accent/20" aria-hidden="true"/>
              <div className="relative overflow-hidden rounded-lg border border-border bg-surface shadow-[0_12px_32px_rgba(17,24,39,0.06)]">
                <div className="flex items-center justify-between border-b border-border px-lg py-md">
                  <div className="flex items-center gap-md"><span className="relative"><img src={STITCH_AVATARS['Marcus Chen']} alt="Marcus Chen" className="h-9 w-9 rounded-full object-cover"/><span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-surface"/></span><div><p className="font-title text-title-sm text-on-surface">Marcus Chen</p><p className="font-label text-label-sm text-on-surface-variant">Active now</p></div></div>
                  <span className="rounded-full bg-accent-container px-sm py-xs font-label text-label-sm text-on-accent-container">Direct</span>
                </div>
                <div className="flex flex-col gap-md bg-background/50 p-lg">
                  <div className="flex max-w-[82%] items-end gap-sm"><img src={STITCH_AVATARS['Marcus Chen']} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover"/><div className="rounded-lg rounded-bl-xs border border-border bg-[rgb(var(--color-bubble-received))] px-md py-sm shadow-[0_1px_2px_rgba(17,24,39,0.03)]"><p className="font-body text-body-sm text-on-surface">Just shared the updated Q1 launch notes. Ready when you are!</p><span className="mt-xs block font-mono text-mono-sm tabular-nums text-on-surface-variant">10:38 AM</span></div></div>
                  <div className="flex max-w-[82%] items-end justify-end gap-sm self-end"><div className="rounded-lg rounded-br-xs bg-[rgb(var(--color-bubble-sent))] px-md py-sm text-[rgb(var(--color-bubble-sent-text))] shadow-[0_4px_12px_rgba(79,70,229,0.2)]"><p className="font-body text-body-sm">Looks super crisp. Let's bring Aria and Devon into the thread.</p><div className="mt-xs flex items-center justify-end gap-xs"><span className="font-mono text-mono-sm tabular-nums text-white/80">10:40 AM</span><span className="material-symbols-outlined text-[14px] text-accent" aria-label="Read">done_all</span></div></div></div>
                  <div className="flex items-center gap-sm"><img src={STITCH_AVATARS['Marcus Chen']} alt="" className="h-7 w-7 rounded-full object-cover"/><div className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-md py-xs"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60"/><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60 [animation-delay:120ms]"/><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60 [animation-delay:240ms]"/></div></div>
                </div>
              </div>
              <div className="hero-float absolute -bottom-5 -left-6 hidden max-w-[260px] items-center gap-md rounded-md border border-border bg-surface p-md shadow-[0_14px_34px_rgba(23,37,84,0.12)] sm:flex"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-muted text-primary"><span className="material-symbols-outlined text-[18px]">bolt</span></div><div><p className="font-title text-title-sm text-on-surface">Delivered in 24ms</p><p className="font-body text-body-sm text-on-surface-variant">End-to-end synced</p></div></div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-border bg-surface py-3xl md:py-4xl"><div className="mx-auto max-w-[1200px] px-lg md:px-xl">
        <div className="mb-2xl max-w-xl"><h2 className="mb-md text-balance font-display text-display-md-mobile text-deep-brand md:text-display-md">Built for focus, speed, and human warmth.</h2><p className="text-pretty font-body text-body-lg text-on-surface-variant">Every detail in CHIT CHAT is engineered to keep conversations effortless—whether you are messaging one teammate or coordinating a whole studio.</p></div>
        <div className="grid grid-cols-1 items-stretch gap-xl md:grid-cols-3">
          <Feature icon="bolt" title="Real-time presence" text="See who is online, live typing indicators, and instant read receipts without refreshing or waiting."/>
          <Feature icon="forum" title="Structured group spaces" text="Keep project discussions, member rosters, and conversation details organized in one calm three-panel view." accent="accent"/>
          <Feature icon="verified_user" title="Private by default" text="Private conversations with clear online presence and message controls across every device." accent="success"/>
        </div>
      </div></section>

      <section id="about" className="py-3xl md:py-4xl"><div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-2xl px-lg lg:grid-cols-12 md:px-xl">
        <div className="flex flex-col gap-lg lg:col-span-5"><h2 className="text-balance font-display text-display-md-mobile text-deep-brand md:text-display-md">Group conversations that never feel noisy.</h2><p className="text-pretty font-body text-body-lg text-on-surface-variant">Switch effortlessly between direct messages and focused group conversations with clear history, people search, and member details.</p><ul className="flex flex-col gap-md pt-xs">{['Three-panel desktop layout & fluid mobile view','Instant search across people and conversations','Clear member directory and group info drawer'].map(text => <li key={text} className="flex items-center gap-md font-body text-body-md text-on-surface"><span className="material-symbols-outlined text-[20px] text-primary">check_circle</span>{text}</li>)}</ul></div>
        <div className="lg:col-span-7"><div className="rounded-lg border border-border bg-surface p-xl shadow-[0_12px_32px_rgba(23,37,84,0.06)]"><div className="flex items-center justify-between border-b border-border pb-lg"><div className="flex items-center gap-md"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-deep-brand font-title text-title-sm text-on-deep-brand">PL</div><div><p className="font-title text-title-md text-on-surface">Product Launch · 2027</p><p className="font-body text-body-sm text-on-surface-variant">Group conversation</p></div></div><div className="flex -space-x-2">{['Elena Vance','Marcus Chen','Aria Sato'].map(name => <img key={name} src={STITCH_AVATARS[name]} alt={name} className="h-8 w-8 rounded-full object-cover ring-2 ring-surface"/>)}</div></div><div className="flex flex-col gap-md pt-lg"><LandingMessage name="Sofia Alvarez" text="Landing page copy is finalized. Love how calm the typography feels."/><LandingMessage name="Devon Brooks" text="WebSocket sync is holding steady and the conversation is ready to go."/></div></div></div>
      </div></section>

      <section className="bg-deep-brand py-3xl text-on-deep-brand md:py-4xl"><div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-2xl px-lg md:flex-row md:items-center md:px-xl"><div className="flex max-w-xl flex-col gap-md"><p className="font-label text-label-md uppercase tracking-wider text-accent">Privacy &amp; Reliability</p><h2 className="text-balance font-display text-display-md-mobile md:text-display-md">Good conversations. Better connections.</h2><p className="text-pretty font-body text-body-lg text-on-deep-brand/80">Start messaging with your team and friends in seconds. No clutter, no distractions.</p></div><div className="flex shrink-0 flex-wrap items-center gap-md"><Link href="/register" className="inline-flex items-center justify-center rounded bg-primary px-xl py-md font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-surface hover:text-deep-brand">Create Free Account</Link><Link href="/chat" className="inline-flex items-center justify-center rounded border border-on-deep-brand/25 px-xl py-md font-label text-label-lg text-on-deep-brand transition-colors duration-state-change hover:bg-on-deep-brand/10">Preview Dashboard</Link></div></div></section>
    </main>
    <footer className="border-t border-border bg-surface py-xl"><div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-md px-lg sm:flex-row md:px-xl"><div className="flex items-center gap-sm"><span className="font-headline text-title-sm font-bold text-deep-brand">CHIT CHAT</span><span className="font-body text-body-sm text-on-surface-variant">— Good conversations. Better connections.</span></div><div className="flex items-center gap-xl font-body text-body-sm text-on-surface-variant"><a href="#features" className="hover:text-on-surface">Features</a><a href="#about" className="hover:text-on-surface">About</a><Link href="/login" className="hover:text-on-surface">Sign In</Link></div></div></footer>
  </div>;
}

function Feature({ icon, title, text, accent = 'primary' }) {
  const backgrounds = { primary: 'bg-muted text-primary', accent: 'bg-accent-container text-on-accent-container', success: 'bg-success-container text-on-success-container' };
  return <article className="flex flex-col gap-md rounded-md border border-border bg-background p-xl"><div className={`flex h-10 w-10 items-center justify-center rounded ${backgrounds[accent]}`}><span className="material-symbols-outlined text-[20px]">{icon}</span></div><h3 className="font-title text-title-lg text-on-surface">{title}</h3><p className="font-body text-body-md text-on-surface-variant">{text}</p></article>;
}
function LandingMessage({ name, text }) { return <div className="flex items-start gap-md"><img src={STITCH_AVATARS[name]} alt={name} className="h-8 w-8 shrink-0 rounded-full object-cover"/><div className="rounded-lg rounded-tl-xs border border-border bg-background px-md py-sm"><p className="mb-xs font-label text-label-md text-deep-brand">{name}</p><p className="font-body text-body-sm text-on-surface">{text}</p></div></div>; }
