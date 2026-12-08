import React from 'react';
import { resolveGameStatIcon } from './statIcons';

export function SupportTypeIcon({ type, size = 'sm', className = '' }) {
  const cfg = resolveGameStatIcon(type);
  const sizeClass =
    size === '2xs'
      ? 'w-4 h-4'
      : size === 'xs'
        ? 'w-[18px] h-[18px]'
        : size === 'md'
          ? 'w-6 h-6'
          : size === 'lg'
            ? 'w-7 h-7'
            : 'w-5 h-5';

  return (
    <img
      src={cfg.src}
      alt=""
      aria-hidden="true"
      title={cfg.label}
      decoding="async"
      draggable={false}
      className={`${sizeClass} object-contain inline-block shrink-0 select-none ${className}`.trim()}
    />
  );
}
