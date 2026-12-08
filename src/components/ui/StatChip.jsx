import React from 'react';
import { resolveStatConfig } from './uiConfig';
import { GAME_STAT_ICONS } from './statIcons';

export function StatChip({
  stat,
  label = null,
  value = null,
  compact = false,
  icon = null,
  showIcon = true,
  className = '',
  ...rest
}) {
  const cfg = resolveStatConfig(stat);
  const text = label || cfg.label;
  const gameIcon = GAME_STAT_ICONS[String(stat || '').trim().toLowerCase()];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-chip font-semibold leading-tight ${
        compact ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs'
      } ${cfg.className} ${className}`.trim()}
      {...rest}
    >
      {icon ? (
        <span className="shrink-0 inline-flex items-center">{icon}</span>
      ) : (
        showIcon &&
        gameIcon && (
          <img
            src={gameIcon.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            draggable={false}
            className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} object-contain shrink-0 select-none`}
          />
        )
      )}
      <span>{text}</span>
      {value !== null && value !== undefined && (
        <span className="font-mono font-bold tabular-nums">{value}</span>
      )}
    </span>
  );
}
