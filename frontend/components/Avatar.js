export default function Avatar({ user, size = 44, className = '', online = false }) {
  const label = user?.name || '?';
  const initials = label.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
    {user?.avatarUrl
      ? <img src={user.avatarUrl} alt={label} className="h-full w-full rounded-full border border-border object-cover" />
      : <span aria-label={label} className="flex h-full w-full items-center justify-center rounded-full bg-muted font-title text-title-sm text-on-muted">{initials}</span>}
    {online && <span aria-label="Online" className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-success" />}
  </span>;
}
