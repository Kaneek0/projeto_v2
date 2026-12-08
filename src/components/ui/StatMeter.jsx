import React from 'react';
import { SupportTypeIcon } from './SupportTypeIcon';
import { computeSegments, resolveStatMeterConfig } from './uiConfig';

// oxlint-disable-next-line react/only-export-components
export { computeSegments };

export function StatMeter({
  label,
  type = 'Speed',
  value = 0,
  cap = 1500,
  className = '',
}) {
  const meta = resolveStatMeterConfig(type);
  const parsedCap = Number(cap);
  const safeCap = Number.isFinite(parsedCap) && parsedCap > 0 ? Math.round(parsedCap) : 1500;
  const parsedValue = Number(value);
  const numericValue = Number.isFinite(parsedValue) ? Math.max(0, Math.round(parsedValue)) : 0;
  const isAtCap = numericValue >= safeCap;
  const pct = Math.min(100, Math.round((numericValue / safeCap) * 100));
  const segments = computeSegments(numericValue, safeCap, 5);

  return (
    <div
      className={`bg-subsurface border border-line rounded-control px-2.5 py-2 space-y-1.5 text-left ${className}`.trim()}
    >
      <div className={`flex items-center justify-between gap-1 ${meta.text}`}>
        <span className="flex items-center gap-1 min-w-0">
          <SupportTypeIcon type={type} size="2xs" />
          <span className="text-2xs font-extrabold tracking-wide truncate">{label}</span>
        </span>
      </div>

      <div className="font-mono font-extrabold text-sm sm:text-base tabular-nums text-ink leading-tight">
        {numericValue}
      </div>

      <div
        role="meter"
        aria-valuenow={numericValue}
        aria-valuemin={0}
        aria-valuemax={safeCap}
        aria-label={`Meta de ${meta.name}: ${numericValue} de ${safeCap}`}
        className="grid grid-cols-5 gap-[2px] h-[10px]"
      >
        {segments.map((fraction, idx) => (
          <div
            key={idx}
            className="h-full bg-surface border border-line rounded-[2px] overflow-hidden"
          >
            <div
              className={`h-full ${meta.fill} transition-[width] duration-200 motion-reduce:transition-none`}
              style={{ width: `${Math.round(fraction * 1000) / 10}%` }}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1 text-2xs text-ink-muted leading-tight">
        {isAtCap ? (
          <>
            <span className="font-mono tabular-nums">limite {safeCap}</span>
            <span className="px-1.5 py-0.5 rounded-chip bg-gold-bg border border-gold-solid text-gold-text font-extrabold leading-none">
              no limite
            </span>
          </>
        ) : (
          <span className="font-mono tabular-nums">
            {pct}% de {safeCap}
          </span>
        )}
      </div>
    </div>
  );
}
