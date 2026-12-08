import React, { useId, useRef } from 'react';
import { Check } from 'lucide-react';
import { getChoiceAptitudeBadgeClass, getNextChoiceIndex } from './uiConfig';

const COLUMN_CLASSES = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};

export function ChoiceGroup({
  label,
  options = [],
  value,
  onChange,
  columns = 2,
  className = '',
}) {
  const labelId = useId();
  const buttonRefs = useRef([]);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const gridCols = COLUMN_CLASSES[columns] || COLUMN_CLASSES[2];

  const handleKeyDown = (event, index) => {
    const nextIndex = getNextChoiceIndex(index, event.key, options.length);
    if (nextIndex === -1) return;
    event.preventDefault();
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    buttonRefs.current[nextIndex]?.focus();
    if (onChange) {
      onChange(nextOption.value);
    }
  };

  return (
    <div className={`space-y-1.5 ${className}`.trim()}>
      <div
        id={labelId}
        className="text-2xs font-bold text-ink-secondary uppercase tracking-wide"
      >
        {label}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={`grid ${gridCols} gap-1.5`}
      >
        {options.map((opt, idx) => {
          const isSelected = opt.value === value;
          const isFocusable = selectedIndex === -1 ? idx === 0 : isSelected;
          const gradeLetter =
            opt.grade !== undefined && opt.grade !== null && String(opt.grade).trim() !== ''
              ? String(opt.grade).trim().toUpperCase()
              : '—';
          const badgeClass = getChoiceAptitudeBadgeClass(opt.grade, isSelected);

          return (
            <button
              key={opt.value}
              ref={(el) => {
                buttonRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isFocusable ? 0 : -1}
              onClick={() => onChange && onChange(opt.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`min-h-[40px] py-2 px-2.5 rounded-control border text-xs font-bold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-turf-solid border-turf-solid text-turf-on'
                  : 'bg-subsurface border-line text-ink-secondary hover:border-line-strong'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                {isSelected && (
                  <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{opt.label}</span>
              </span>
              <span className="flex items-center gap-1 shrink-0">
                {opt.recommended && (
                  <>
                    <span
                      aria-hidden="true"
                      className={`text-xs leading-none ${
                        isSelected ? 'text-turf-on' : 'text-gold-text'
                      }`}
                    >
                      ★
                    </span>
                    <span className="sr-only">melhor fit</span>
                  </>
                )}
                {opt.grade !== undefined && (
                  <span
                    className={`font-mono text-2xs font-extrabold px-1.5 py-0.5 rounded-chip border leading-none ${badgeClass}`}
                  >
                    {gradeLetter}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
