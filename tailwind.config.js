/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"M PLUS Rounded 1c"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        pixel: ['"Pixelify Sans"', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '1rem' }],
        ui: ['13px', { lineHeight: '1.25rem' }],
      },
      colors: {
        canvas: 'var(--canvas)',
        surface: 'var(--surface)',
        subsurface: 'var(--subsurface)',
        'surface-hover': 'var(--surface-hover)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        ink: 'var(--ink)',
        'ink-secondary': 'var(--ink-secondary)',
        'ink-muted': 'var(--ink-muted)',
        'scrim-ink': 'var(--scrim-ink)',
        'scrim-pill': 'var(--scrim-pill)',
        turf: {
          DEFAULT: 'var(--turf)',
          solid: 'var(--turf-solid)',
          on: 'var(--turf-on)',
          bg: 'var(--turf-bg)',
        },
        sakura: {
          DEFAULT: 'var(--sakura)',
          solid: 'var(--sakura-solid)',
          on: 'var(--sakura-on)',
          bg: 'var(--sakura-bg)',
        },
        gold: {
          DEFAULT: 'var(--gold)',
          solid: 'var(--gold-solid)',
          on: 'var(--gold-on)',
          bg: 'var(--gold-bg)',
          text: 'var(--gold-text)',
        },
        navy: {
          DEFAULT: 'var(--navy)',
          solid: 'var(--navy-solid)',
          on: 'var(--navy-on)',
        },
        sky: {
          DEFAULT: 'var(--sky)',
          solid: 'var(--sky-solid)',
          on: 'var(--sky-on)',
          bg: 'var(--sky-bg)',
        },
        'stat-speed': {
          bg: 'var(--stat-speed-bg)',
          text: 'var(--stat-speed-text)',
        },
        'stat-stamina': {
          bg: 'var(--stat-stamina-bg)',
          text: 'var(--stat-stamina-text)',
        },
        'stat-power': {
          bg: 'var(--stat-power-bg)',
          text: 'var(--stat-power-text)',
        },
        'stat-guts': {
          bg: 'var(--stat-guts-bg)',
          text: 'var(--stat-guts-text)',
        },
        'stat-wit': {
          bg: 'var(--stat-wit-bg)',
          text: 'var(--stat-wit-text)',
        },
        'stat-friend': {
          bg: 'var(--stat-friend-bg)',
          text: 'var(--stat-friend-text)',
        },
        'stat-group': {
          bg: 'var(--stat-group-bg)',
          text: 'var(--stat-group-text)',
        },
        'rarity-ssr': {
          bg: 'var(--rarity-ssr-bg)',
          text: 'var(--rarity-ssr-text)',
          border: 'var(--rarity-ssr-border)',
        },
        'rarity-sr': {
          bg: 'var(--rarity-sr-bg)',
          text: 'var(--rarity-sr-text)',
          border: 'var(--rarity-sr-border)',
        },
        'rarity-r': {
          bg: 'var(--rarity-r-bg)',
          text: 'var(--rarity-r-text)',
          border: 'var(--rarity-r-border)',
        },
        'scn-accent': {
          DEFAULT: 'var(--scn-accent)',
          bg: 'var(--scn-accent-bg)',
          on: 'var(--scn-accent-on)',
        },
      },
      borderRadius: {
        chip: '8px',
        control: '10px',
        card: '12px',
        pill: '999px',
      },
      boxShadow: {
        paper: 'var(--paper-shadow)',
        'paper-pressed': 'var(--paper-shadow-pressed)',
      },
    },
  },
  plugins: [],
};