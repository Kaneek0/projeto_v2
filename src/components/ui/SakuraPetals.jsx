import React from 'react';

const PETALS = [
  { id: 'p1', left: '8%', top: '12%', size: 'w-2.5 h-1.5', duration: '6.8s', delay: '0s' },
  { id: 'p2', left: '26%', top: '6%', size: 'w-2 h-1.5', duration: '7.6s', delay: '1.2s' },
  { id: 'p3', left: '54%', top: '10%', size: 'w-2.5 h-1.5', duration: '6.4s', delay: '2.1s' },
  { id: 'p4', left: '78%', top: '8%', size: 'w-2 h-1.5', duration: '7.9s', delay: '0.7s' },
  { id: 'p5', left: '90%', top: '18%', size: 'w-2 h-1', duration: '7.2s', delay: '1.8s' },
];

export function SakuraPetals({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none motion-reduce:hidden ${className}`.trim()}
    >
      {PETALS.map((petal) => (
        <span
          key={petal.id}
          className={`tracen-sakura-petal absolute ${petal.size}`}
          style={{
            left: petal.left,
            top: petal.top,
            '--petal-duration': petal.duration,
            '--petal-delay': petal.delay,
          }}
        />
      ))}
    </div>
  );
}
