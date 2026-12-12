import React from 'react';
import { PENNANT_TONES, PENNANT_SIZES } from './uiConfig';

export function Pennant({
  tone,
  rarity,
  size = 'sm',
  className = '',
  children,
  ...rest
}) {
  const key = String(tone || rarity || 'ssr').toLowerCase();
  const toneClass = PENNANT_TONES[key] || PENNANT_TONES.r;
  const sizeClass = PENNANT_SIZES[size] || PENNANT_SIZES.sm;
  const content = children ?? (rarity ? String(rarity).toUpperCase() : null);

  return (
    <span
      className={`inline-flex items-center font-mono font-extrabold tracking-wide leading-none tracen-pennant select-none ${toneClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {content}
    </span>
  );
}
