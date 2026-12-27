import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { isSafeDisplayImageSrc } from '../lib/validation';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fit?: 'cover' | 'contain';
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fit = 'cover',
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = !failed ? isSafeDisplayImageSrc(src) : '';

  if (!safeSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F7EEE2] text-[#8F1D24]/60 p-6 text-center ${className}`}
      >
        <ImageIcon className="w-8 h-8 mb-2 stroke-[1.5]" aria-hidden="true" />
        <span className="text-xs text-[#5C464C] leading-relaxed">
          {fallbackLabel || 'لا توجد صورة مرفقة'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
      loading="lazy"
    />
  );
}
