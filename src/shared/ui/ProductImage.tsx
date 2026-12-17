import { useState } from 'react';
import { assetUrl } from '@/shared/lib/assets';

interface ProductImageProps {
  /** Путь относительно public/assets/. */
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

/**
 * Изображение фиксированного соотношения 4:5 (object-cover без растяжения).
 * При ошибке загрузки показывает подпись вместо битой картинки.
 */
export function ProductImage({ src, alt, className = '', priority = false, sizes }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div role="img" aria-label={alt} className={`grid h-full w-full place-items-center bg-sand p-4 text-center text-sm text-muted ${className}`}>
        {alt}
      </div>
    );
  }
  return (
    <img
      src={assetUrl(src)}
      alt={alt}
      width={800}
      height={1000}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
