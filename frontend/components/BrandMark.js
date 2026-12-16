export default function BrandMark({ size = 32, textClass = '' }) {
  return <span className="inline-flex items-center gap-sm">
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M9 14.5C9 11.4624 11.4624 9 14.5 9H17.5C20.5376 9 23 11.4624 23 14.5C23 17.5376 20.5376 20 17.5 20H13.5L9.5 23V14.5Z" fill="white" />
      <circle cx="13.5" cy="14.5" r="1.25" className="fill-primary" />
      <circle cx="18.5" cy="14.5" r="1.25" className="fill-accent" />
    </svg>
    <span className={`font-headline text-title-md font-bold tracking-tight text-deep-brand ${textClass}`}>CHIT CHAT</span>
  </span>;
}
