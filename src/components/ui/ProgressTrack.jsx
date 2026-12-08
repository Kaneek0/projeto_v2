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
        className="relative h-3.5 bg-subsurface border-y border-dashed border-line-strong"
      >
        <div
          className="h-full bg-turf-solid transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 w-3.5 h-3.5 rounded-pill bg-sakura-solid transition-[left] duration-200"
          style={{ left: `clamp(0px, calc(${pct}% - 7px), calc(100% - 14px))` }}
        />
      </div>
    </div>
  );
}
