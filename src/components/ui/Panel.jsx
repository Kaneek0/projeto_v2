import React from 'react';

const ACCENT_BORDER = {
  scenario: 'border-t-4 border-t-scn-accent',
  turf: 'border-t-4 border-t-turf-solid',
  sakura: 'border-t-4 border-t-sakura-solid',
  gold: 'border-t-4 border-t-gold-solid',
  sky: 'border-t-4 border-t-sky-solid',
  group: 'border-t-4 border-t-stat-group-text',
  none: '',
};

export function Panel({
  as: Component = 'div',
  variant = 'panel',
  accent = 'scenario',
  title = null,
  subtitle = null,
  right = null,
  scenarioId = undefined,
  className = '',
  children,
  ...rest
}) {
  const baseClass =
    variant === 'subpanel'
      ? 'bg-subsurface border border-line rounded-control'
      : `bg-surface border border-line rounded-card shadow-paper ${
          ACCENT_BORDER[accent === false ? 'none' : accent] || ACCENT_BORDER.scenario
        }`;

  return (
    <Component
      data-scenario={scenarioId || undefined}
      className={`${baseClass} min-w-0 ${className}`.trim()}
      {...rest}
    >
      {(title || subtitle || right) && (
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            {title && (
              <h3 className="font-display font-extrabold text-ink text-base leading-snug">
                {title}
              </h3>
            )}
            {subtitle && <p className="text-xs text-ink-secondary mt-0.5">{subtitle}</p>}
          </div>
          {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
        </div>
      )}
      {children}
    </Component>
  );
}
