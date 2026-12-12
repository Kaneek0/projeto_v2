import React, { useCallback, useEffect, useRef, useState } from 'react';

export function Tabs({
  items = [],
  value,
  onChange,
  ariaLabel = 'Abas',
  className = '',
}) {
  const tablistRef = useRef(null);
  const [scrollFade, setScrollFade] = useState({ left: false, right: false });

  const updateScrollFade = useCallback(() => {
    const el = tablistRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setScrollFade({
      left: el.scrollLeft > 4,
      right: maxScroll > 4 && el.scrollLeft < maxScroll - 4,
    });
  }, []);

  useEffect(() => {
    updateScrollFade();
    const el = tablistRef.current;
    if (!el) return undefined;

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollFade) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', updateScrollFade);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateScrollFade);
    };
  }, [updateScrollFade, items.length]);

  useEffect(() => {
    const el = tablistRef.current;
    if (!el) return;
    const activeEl = el.querySelector('[aria-selected="true"]');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      activeEl.scrollIntoView({
        inline: 'center',
        block: 'nearest',
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
    const frameId =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(updateScrollFade)
        : null;
    updateScrollFade();
    return () => {
      if (frameId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameId);
      }
    };
  }, [value, items.length, updateScrollFade]);

  return (
    <div className={`relative max-w-full bg-subsurface border border-line rounded-control ${className}`.trim()}>
      <div
        ref={tablistRef}
        role="tablist"
        aria-label={ariaLabel}
        onScroll={updateScrollFade}
        className="tracen-no-scrollbar flex items-center gap-1 overflow-x-auto snap-x snap-proximity scroll-px-2 p-1 pr-6"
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
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(item.id)}
              className={`snap-start relative min-h-[40px] sm:min-h-0 px-3 sm:px-3.5 py-2 rounded-chip text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border-b-[3px] transition-colors ${
                active
                  ? 'bg-surface text-turf border-turf-solid shadow-paper-pressed'
                  : 'bg-transparent text-ink-secondary border-transparent hover:text-ink hover:bg-surface/60'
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
      {scrollFade.left && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 left-1 w-6 rounded-chip tracen-scroll-fade-left"
        />
      )}
      {scrollFade.right && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 right-1 w-6 rounded-chip tracen-scroll-fade-right"
        />
      )}
    </div>
  );
}
