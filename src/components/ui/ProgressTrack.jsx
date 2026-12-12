import React from 'react';

export function ProgressTrack({
  value = 0,
  min = 0,
  max = 100,
  label = 'Progresso',
  valueText = null,
  showHeader = true,
  className = '',
}) {
  const safeMax = max > min ? max : min + 1;
  const clamped = Math.min(safeMax, Math.max(min, Number(value) || 0));
  const pct = ((clamped - min) / (safeMax - min)) * 100;
  const displayValue = valueText ?? `${Math.round(clamped)} / ${Math.round(safeMax)}`;

  return (
    <div className={`space-y-1.5 ${className}`.trim()}>
      {showHeader && (
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted font-medium">
          <span>{label}</span>
          <span className="font-mono font-bold tabular-nums text-ink-secondary">{displayValue}</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={min}
        aria-valuemax={safeMax}
        aria-valuetext={displayValue}
        className="relative h-2 rounded-pill bg-line overflow-hidden"
      >
        <div
          className="h-full rounded-pill bg-turf-solid motion-safe:transition-[width] motion-safe:duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
