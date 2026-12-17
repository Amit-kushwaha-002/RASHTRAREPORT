import { useEffect, useState } from 'react';
import { resolveArticleImage } from '@/utils/format';

interface EditorialImageProps {
  src?: string;
  alt: string;
  categorySlug?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function EditorialImage({
  src,
  alt,
  categorySlug = 'india',
  className = '',
  loading = 'lazy',
}: EditorialImageProps) {
  const fallback = `/editorial/${categorySlug}.svg`;
  const [imgSrc, setImgSrc] = useState(() => resolveArticleImage(src, categorySlug));

  useEffect(() => {
    setImgSrc(resolveArticleImage(src, categorySlug));
  }, [src, categorySlug]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== fallback) setImgSrc(fallback);
      }}
      className={`bg-[var(--rr-surface-muted)] ${className}`}
    />
  );
}
