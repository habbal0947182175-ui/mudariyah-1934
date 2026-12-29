import { useState } from 'react';
import { isSafeDisplayImageSrc } from '../lib/validation';

export const DEFAULT_TROOP_LOGO = '/assets/aistudio/____________d3b2ce8b.PNG';

interface TroopEmblemProps {
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showPlaceholderNote?: boolean;
  className?: string;
  imgClassName?: string;
}

const SIZE_CLASSES = {
  sm: 'w-11 h-11',
  md: 'w-20 h-20',
  lg: 'w-44 h-44 sm:w-52 sm:h-52',
  xl: 'w-56 h-56 sm:w-72 sm:h-72',
} as const;

export function TroopEmblem({
  logoUrl,
  size = 'lg',
  className = '',
  imgClassName = '',
}: TroopEmblemProps) {
  const [customFailed, setCustomFailed] = useState(false);
  const customSrc = isSafeDisplayImageSrc(logoUrl);
  const src = customSrc && !customFailed ? customSrc : DEFAULT_TROOP_LOGO;

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 bg-transparent p-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={src}
        alt="شعار الفوج الأول (المضرية) في حمص"
        referrerPolicy="no-referrer"
        onError={() => {
          if (customSrc && !customFailed) {
            setCustomFailed(true);
          }
        }}
        className={`w-full h-full object-contain bg-transparent select-none ${imgClassName}`}
        draggable={false}
      />
    </div>
  );
}
