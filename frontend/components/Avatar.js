'use client';

import { useEffect, useRef, useState } from 'react';

export default function Avatar({ user, size = 44, className = '', online = false, bordered = true }) {
  const label = user?.name || '?';
  const initials = label.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const [failedImageSrc, setFailedImageSrc] = useState('');
  const imgRef = useRef(null);
  const imageSrc = user?.avatarUrl;
  const showImage = imageSrc && failedImageSrc !== imageSrc;

  useEffect(() => {
    if (!showImage) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailedImageSrc(imageSrc);
  }, [showImage, imageSrc]);

  return <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
    {showImage
      ? <img ref={imgRef} src={imageSrc} alt={label} onError={() => setFailedImageSrc(imageSrc)} className={bordered ? 'h-full w-full rounded-full border border-border object-cover' : 'h-full w-full rounded-full object-cover'} />
      : <span role="img" aria-label={label} className="flex h-full w-full items-center justify-center rounded-full bg-muted font-title text-title-sm text-on-muted">{initials}</span>}
    {online && <span aria-label="Online" className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-success" />}
  </span>;
}
