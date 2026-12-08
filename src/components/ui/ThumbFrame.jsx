import React from 'react';

export function ThumbFrame({
  rarity = null,
  className = '',
  children,
  ...rest
}) {
  const isSsr = String(rarity || '').toUpperCase() === 'SSR';
  const borderClass = isSsr ? 'border-rarity-ssr-border' : 'border-line-strong';

  return (
    <div
      className={`relative overflow-hidden rounded-control border-2 bg-subsurface shrink-0 ${borderClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
