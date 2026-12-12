import React from 'react';
import { BUTTON_VARIANTS, BUTTON_SIZES } from './uiConfig';

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  const variantClass = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.tertiary;
  const sizeClass = BUTTON_SIZES[size] || BUTTON_SIZES.md;

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-pill font-bold whitespace-nowrap transition-all duration-150 ease-out hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${variantClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
