import React from 'react';

export function Tabs({
  items = [],
  value,
  onChange,
  ariaLabel = 'Abas',
  className = '',
}) {
  return (
    <div className={`relative max-w-full bg-subsurface border border-line rounded-control ${className}`.trim()}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-center gap-1 overflow-x-auto snap-x snap-proximity scroll-px-2 p-1 pr-6 sm:pr-1"
      >
        {items.map((item) => {
          const active = item.id === value;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={`snap-start relative min-h-[40px] sm:min-h-0 px-3.5 py-2 rounded-chip text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border-b-[3px] transition-colors ${
                active
                  ? 'bg-surface text-turf border-turf-solid shadow-paper-pressed'
                  : 'bg-transparent text-ink-secondary border-transparent hover:text-ink hover:bg-surface'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== null && (
                <span className="font-mono text-2xs px-1.5 py-0.5 rounded-chip bg-subsurface text-ink-secondary">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none sm:hidden absolute inset-y-1 right-1 w-6 rounded-chip tracen-scroll-fade-right"
      />
    </div>
  );
}
