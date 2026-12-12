import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Panel, Button } from './ui';

export default function SectionDrawer({
  title,
  subtitle = null,
  icon = null,
  summary = null,
  defaultOpen = false,
  variant = 'subpanel',
  accentClass = 'text-turf',
  headerRight = null,
  children,
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const headerPadClass =
    variant === 'panel'
      ? 'px-3 py-3 sm:px-5 sm:py-4'
      : variant === 'inline'
        ? 'pb-1'
        : 'px-3 py-2.5 sm:px-4 sm:py-3';

  const bodyPadClass =
    variant === 'panel'
      ? 'px-3 pb-3 pt-3 sm:px-5 sm:pb-5 sm:pt-3.5 border-t border-line'
      : variant === 'inline'
        ? 'pt-3'
        : 'px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3 border-t border-line';

  const content = (
    <>
      <div className={`${headerPadClass} flex flex-wrap items-center justify-between gap-2.5`}>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center gap-2.5 text-left group min-w-0 basis-[200px] flex-1 rounded-control"
        >
          <span
            className={`p-1.5 rounded-chip bg-surface border border-line-strong ${accentClass} group-hover:border-current transition-colors shrink-0`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {icon && <span className="shrink-0 flex items-center">{icon}</span>}
                <span
                  title={typeof title === 'string' ? title : undefined}
                  className="text-sm font-display font-extrabold text-ink line-clamp-2 sm:truncate leading-snug"
                >
                  {title}
                </span>
              </span>
              {summary && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-ink-muted text-xs">
                    ·
                  </span>
                  <span className="basis-full sm:basis-auto text-xs font-semibold text-ink-secondary truncate max-w-full">
                    {summary}
                  </span>
                </>
              )}
            </div>
            {subtitle && (
              <p className="text-2xs text-ink-muted mt-0.5 leading-snug">{subtitle}</p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {headerRight}
          <Button
            variant="tertiary"
            size="xs"
            aria-expanded={isOpen}
            aria-label={`${isOpen ? 'Recolher' : 'Abrir'} ${title}`}
            onClick={() => setIsOpen((prev) => !prev)}
            className="text-ink-secondary"
          >
            {isOpen ? 'Recolher' : 'Abrir'}
          </Button>
        </div>
      </div>

      {isOpen && <div className={`${bodyPadClass} tracen-drawer-body`}>{children}</div>}
    </>
  );

  if (variant === 'inline') {
    return <div className="pt-3 border-t border-line">{content}</div>;
  }

  return (
    <Panel
      variant={variant === 'panel' ? 'panel' : 'subpanel'}
      accent={variant === 'panel' ? 'scenario' : 'none'}
      className="overflow-hidden"
    >
      {content}
    </Panel>
  );
}
