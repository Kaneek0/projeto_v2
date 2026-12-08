import React, { useState, useEffect, useId } from 'react';

export function UmaCrestIcon({ className = 'w-5 h-5' }) {
  const uid = useId().replace(/:/g, '');
  const gradShoe = `uma-shoe-${uid}`;
  const gradStar = `uma-star-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradShoe} x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="55%" stopColor="#E11D74" />
          <stop offset="100%" stopColor="#9D174D" />
        </linearGradient>
        <linearGradient id={gradStar} x1="12" y1="6.5" x2="12" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12.5" r="8.5" fill="currentColor" fillOpacity="0.08" />
      <path
        d="M6.4 4.8C4.4 7.2 3.8 10.6 4.7 13.9c1 3.7 3.8 6.1 7.3 6.1s6.3-2.4 7.3-6.1c.9-3.3.3-6.7-1.7-9.1"
        stroke={`url(#${gradShoe})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M6.7 5.3C5 7.4 4.5 10.5 5.3 13.5c.9 3.2 3.3 5.3 6.7 5.3s5.8-2.1 6.7-5.3c.8-3 .3-6.1-1.4-8.2"
        stroke="#FBCFE8"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <path
        d="M4.8 4.4l3 2.1M19.2 4.4l-3 2.1"
        stroke={`url(#${gradShoe})`}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="5.9" cy="11.2" r="0.7" fill="#FFF1F2" />
      <circle cx="18.1" cy="11.2" r="0.7" fill="#FFF1F2" />
      <circle cx="7.4" cy="15.8" r="0.7" fill="#FFF1F2" />
      <circle cx="16.6" cy="15.8" r="0.7" fill="#FFF1F2" />
      <path
        d="M12 6.6l1.35 2.75 3.03.44-2.19 2.13.52 3.02L12 13.51l-2.71 1.43.52-3.02-2.19-2.13 3.03-.44L12 6.6z"
        fill={`url(#${gradStar})`}
        stroke="#B45309"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SupportDeckIcon({ className = 'w-6 h-6' }) {
  const uid = useId().replace(/:/g, '');
  const gradBack = `deck-back-${uid}`;
  const gradBorder = `deck-border-${uid}`;
  const gradGem = `deck-gem-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradBack} x1="3" y1="4" x2="14" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={gradBorder} x1="8" y1="3" x2="21" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id={gradGem} x1="14.5" y1="6.8" x2="14.5" y2="13.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect
        x="3.2"
        y="4.6"
        width="10.8"
        height="15"
        rx="2.1"
        transform="rotate(-12 8.6 12.1)"
        fill={`url(#${gradBack})`}
        stroke="#1D4ED8"
        strokeWidth="1.2"
      />
      <rect
        x="8.2"
        y="3.3"
        width="12.2"
        height="16.8"
        rx="2.4"
        fill="#FFFFFF"
        stroke={`url(#${gradBorder})`}
        strokeWidth="1.8"
      />
      <rect x="9.9" y="5" width="8.8" height="9.4" rx="1.2" fill="#E0F2FE" />
      <path d="M10.1 8.5L13.6 5H16.2L10.1 11.1V8.5Z" fill="#BAE6FD" fillOpacity="0.7" />
      <path
        d="M14.3 6.8l1.05 2.15 2.15 1.05-2.15 1.05-1.05 2.15-1.05-2.15-2.15-1.05 2.15-1.05 1.05-2.15z"
        fill={`url(#${gradGem})`}
        stroke="#D97706"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <rect x="10.2" y="15.5" width="8.2" height="1.4" rx="0.7" fill="#0284C7" />
      <rect x="10.2" y="17.5" width="5.2" height="1.1" rx="0.55" fill="#7DD3FC" />
    </svg>
  );
}

export function ParentLineageIcon({ className = 'w-5 h-5' }) {
  const uid = useId().replace(/:/g, '');
  const gradMain = `parent-main-${uid}`;
  const gradBlue = `parent-blue-${uid}`;
  const gradPink = `parent-pink-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradBlue} x1="3" y1="3" x2="9" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={gradPink} x1="15" y1="3" x2="21" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
        <linearGradient id={gradMain} x1="12" y1="11.5" x2="12" y2="21.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="50%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#6B21A8" />
        </linearGradient>
      </defs>
      <path
        d="M6.4 8.5C6.4 12.2 10.6 11.4 12 14.5M17.6 8.5C17.6 12.2 13.4 11.4 12 14.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      <path
        d="M6.4 2.8L9.6 6L6.4 9.2L3.2 6L6.4 2.8Z"
        fill={`url(#${gradBlue})`}
        stroke="#0369A1"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <circle cx="6.4" cy="6" r="1" fill="#E0F2FE" />
      <path
        d="M17.6 2.8L20.8 6L17.6 9.2L14.4 6L17.6 2.8Z"
        fill={`url(#${gradPink})`}
        stroke="#9D174D"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <circle cx="17.6" cy="6" r="1" fill="#FCE7F3" />
      <path
        d="M12 11.4l1.45 2.95 3.25.48-2.35 2.28.55 3.24L12 18.82l-2.9 1.53.55-3.24-2.35-2.28 3.25-.48L12 11.4z"
        fill={`url(#${gradMain})`}
        stroke="#581C87"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="16" r="1.15" fill="#FDE047" />
    </svg>
  );
}

export function InventoryTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.8L4.5 6v5.4c0 5 3.2 8.7 7.5 9.9 4.3-1.2 7.5-4.9 7.5-9.9V6L12 2.8z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 10.1c-.4 1.3-.1 2.9.9 3.8.6.5 1.2.8 1.8.8s1.2-.3 1.8-.8c1-.9 1.3-2.5.9-3.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="9.2" r="1" fill="currentColor" />
    </svg>
  );
}

export function BuildSimTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.5 3.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6 1.6-4.4z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M18.2 13.5l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="6.2" cy="17.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function TeamTrialsTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 4h10v5.5c0 2.8-2.2 5-5 5s-5-2.2-5-5V4z"
        fill="currentColor"
        fillOpacity="0.15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M7 5.5H4.8c-.7 0-1.2.6-1.1 1.4.3 1.7 1.5 3 3.3 3.3M17 5.5h2.2c.7 0 1.2.6 1.1 1.4-.3 1.7-1.5 3-3.3 3.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 14.5v4.2M8.5 20h7"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12 6.8l.65 1.35 1.5.22-1.08 1.05.25 1.48L12 10.2l-1.32.7.25-1.48-1.08-1.05 1.5-.22L12 6.8z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CompareMetaTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.5"
        y="5.5"
        width="8.5"
        height="12"
        rx="1.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <rect
        x="12"
        y="3.8"
        width="8.5"
        height="12"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <path
        d="M16.25 12V7.6M14.4 9.4l1.85-1.85 1.85 1.85"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 19.5h12.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function ScenarioGuideTabIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 5.5C3 4.7 3.7 4 4.5 4H10c1.1 0 2 .9 2 2v13.5c0-.8-.7-1.5-1.5-1.5h-6C3.7 18 3 17.3 3 16.5V5.5z"
        fill="currentColor"
        fillOpacity="0.13"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M21 5.5c0-.8-.7-1.5-1.5-1.5H14c-1.1 0-2 .9-2 2v13.5c0-.8.7-1.5 1.5-1.5h6c.8 0 1.5-.7 1.5-1.5V5.5z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M15.4 4.2v4.6l1.3-1 1.3 1V4.2"
        fill="currentColor"
        fillOpacity="0.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 8.5h3.4M5.8 11.8h3.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const CAROTLABS_ICON_SRC = '/assets/carotlabs-icon.png';
let cachedCarotLabsSpriteUrl = null;
let carotLabsSpritePromise = null;

function buildTransparentCarrotSprite() {
  if (typeof window === 'undefined') return Promise.resolve(CAROTLABS_ICON_SRC);
  if (cachedCarotLabsSpriteUrl) return Promise.resolve(cachedCarotLabsSpriteUrl);
  if (carotLabsSpritePromise) return carotLabsSpritePromise;

  carotLabsSpritePromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(CAROTLABS_ICON_SRC);
          return;
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, size, size);

        const imgData = ctx.getImageData(0, 0, size, size);
        const { data } = imgData;
        const visited = new Uint8Array(size * size);
        const queue = new Int32Array(size * size);
        let head = 0;
        let tail = 0;

        const isNeutralBg = (idx) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const a = data[p + 3];
          if (a < 20) return true;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          return min >= 186 && max - min <= 24;
        };

        const enqueue = (x, y) => {
          if (x < 0 || x >= size || y < 0 || y >= size) return;
          const idx = y * size + x;
          if (visited[idx]) return;
          if (!isNeutralBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < size; x += 1) {
          enqueue(x, 0);
          enqueue(x, size - 1);
        }
        for (let y = 1; y < size - 1; y += 1) {
          enqueue(0, y);
          enqueue(size - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          data[idx * 4 + 3] = 0;
          const x = idx % size;
          const y = (idx - x) / size;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        ctx.putImageData(imgData, 0, 0);

        let minX = size;
        let minY = size;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < size; y += 1) {
          for (let x = 0; x < size; x += 1) {
            if (data[(y * size + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX > minX && maxY > minY) {
          const pad = 10;
          const cropW = maxX - minX + 1;
          const cropH = maxY - minY + 1;
          const box = Math.max(cropW, cropH) + pad * 2;
          const out = document.createElement('canvas');
          out.width = 128;
          out.height = 128;
          const octx = out.getContext('2d');
          if (octx) {
            octx.imageSmoothingEnabled = false;
            const drawX = Math.round(((box - cropW) / 2 / box) * 128);
            const drawY = Math.round(((box - cropH) / 2 / box) * 128);
            const drawW = Math.round((cropW / box) * 128);
            const drawH = Math.round((cropH / box) * 128);
            octx.drawImage(canvas, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);
            const resultUrl = out.toDataURL('image/png');
            cachedCarotLabsSpriteUrl = resultUrl;
            resolve(resultUrl);
            return;
          }
        }

        const fallbackUrl = canvas.toDataURL('image/png');
        cachedCarotLabsSpriteUrl = fallbackUrl;
        resolve(fallbackUrl);
      } catch {
        resolve(CAROTLABS_ICON_SRC);
      }
    };
    img.onerror = () => resolve(CAROTLABS_ICON_SRC);
    img.src = CAROTLABS_ICON_SRC;
  });

  return carotLabsSpritePromise;
}

export function CarotLabsIcon({ className = 'w-9 h-9' }) {
  const [src, setSrc] = useState(() => cachedCarotLabsSpriteUrl || CAROTLABS_ICON_SRC);

  useEffect(() => {
    let active = true;
    buildTransparentCarrotSprite().then((url) => {
      if (active && url) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <img
      src={src}
      alt="CarotLabs"
      referrerPolicy="no-referrer"
      className={`${className} pixelated object-contain select-none`}
    />
  );
}

export function CarotLabsWordmark({ className = 'text-xl sm:text-2xl' }) {
  return (
    <span
      className={`font-pixel font-bold tracking-wide leading-none inline-flex items-baseline select-none whitespace-nowrap ${className}`}
    >
      <span className="text-sakura">Carot</span>
      <span className="text-turf">Labs</span>
    </span>
  );
}

export function CarotLabsLogo({ size = 'md', className = '' }) {
  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1.5 select-none whitespace-nowrap ${className}`}>
        <CarotLabsIcon className="w-5 h-5 shrink-0" />
        <CarotLabsWordmark className="text-sm" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-control border border-line-strong bg-surface shadow-paper-pressed group-hover:border-sakura transition-colors select-none whitespace-nowrap ${className}`}
    >
      <CarotLabsIcon className="w-8 h-8 sm:w-9 sm:h-9 -my-1 -ml-0.5 shrink-0 transition-transform duration-150 group-hover:scale-105" />
      <CarotLabsWordmark className="text-xl sm:text-2xl" />
    </span>
  );
}
