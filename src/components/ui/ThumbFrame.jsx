import React from 'react';

export function ThumbFrame({
  rarity = null,
  className = '',
  children,
  ...rest
}) {
  const normRarity = String(rarity || '').toUpperCase();
  const borderClass =
    normRarity === 'SSR'
      ? 'border-rarity-ssr-border'
      : normRarity === 'SR'
        ? 'border-rarity-sr-border'
        : normRarity === 'R'
          ? 'border-rarity-r-border'
          : 'border-line-strong';

  return (
    <div
      className={`relative overflow-hidden rounded-control border-2 bg-subsurface shrink-0 ${borderClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
