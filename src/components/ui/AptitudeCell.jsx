import React from 'react';
import { resolveAptitudeStyle } from './uiConfig';

export function AptitudeCell({
  rank,
  label = null,
  compact = false,
  className = '',
  ...rest
}) {
  const normalized = String(rank || '—').trim().toUpperCase();
  const styles = resolveAptitudeStyle(normalized);

  return (
    <span
      className={`inline-flex items-center justify-between gap-1.5 border rounded-chip font-bold ${
        compact ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs'
      } ${styles.cell} ${className}`.trim()}
      {...rest}
    >
      {label && <span className="text-ink-secondary font-semibold truncate">{label}</span>}
      <span className={`font-mono font-extrabold leading-none ${styles.letter}`}>
        {normalized}
      </span>
    </span>
  );
}
