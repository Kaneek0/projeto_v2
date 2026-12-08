import React from 'react';

const CONTROL_BASE =
  'rounded-control bg-surface border border-line-strong text-ink placeholder:text-ink-muted text-sm px-3 py-2 transition-colors hover:border-ink-muted disabled:opacity-50 disabled:cursor-not-allowed';

function withDefaultWidth(className) {
  return /\bw-/.test(className) ? className : `w-full ${className}`.trim();
}

export function Input({ className = '', ...rest }) {
  return <input className={`${CONTROL_BASE} ${withDefaultWidth(className)}`.trim()} {...rest} />;
}

export function Select({ className = '', children, ...rest }) {
  return (
    <select className={`${CONTROL_BASE} cursor-pointer ${withDefaultWidth(className)}`.trim()} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...rest }) {
  return (
    <textarea
      className={`${CONTROL_BASE} min-h-[88px] ${withDefaultWidth(className)}`.trim()}
      {...rest}
    />
  );
}
