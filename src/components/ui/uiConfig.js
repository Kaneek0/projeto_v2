export const STAT_CHIP_CONFIG = {
  speed: { label: 'Speed', shortLabel: 'SPD', className: 'bg-stat-speed-bg text-stat-speed-text' },
  stamina: { label: 'Stamina', shortLabel: 'STA', className: 'bg-stat-stamina-bg text-stat-stamina-text' },
  power: { label: 'Power', shortLabel: 'PWR', className: 'bg-stat-power-bg text-stat-power-text' },
  guts: { label: 'Guts', shortLabel: 'GUTS', className: 'bg-stat-guts-bg text-stat-guts-text' },
  wit: { label: 'Wit', shortLabel: 'WIT', className: 'bg-stat-wit-bg text-stat-wit-text' },
  wisdom: { label: 'Wit', shortLabel: 'WIT', className: 'bg-stat-wit-bg text-stat-wit-text' },
  friend: { label: 'Pal', shortLabel: 'PAL', className: 'bg-stat-friend-bg text-stat-friend-text' },
  pal: { label: 'Pal', shortLabel: 'PAL', className: 'bg-stat-friend-bg text-stat-friend-text' },
  group: { label: 'Group', shortLabel: 'GRP', className: 'bg-stat-group-bg text-stat-group-text' },
};

const GLOBAL_STAT_LABELS = {
  speed: 'Speed',
  stamina: 'Stamina',
  power: 'Power',
  guts: 'Guts',
  wit: 'Wit',
  wisdom: 'Wit',
  friend: 'Pal',
  pal: 'Pal',
  group: 'Group',
};

export function formatStatLabel(stat) {
  if (!stat) return '';
  const key = String(stat).trim().toLowerCase();
  return GLOBAL_STAT_LABELS[key] || String(stat);
}

export function formatBlueSummaryLabel(label) {
  if (!label) return '';
  return String(label).replace(/\bWisdom\b/g, 'Wit');
}

export const SKILL_ROLE_LABELS = {
  ALL: 'All',
  Geral: 'General',
  Velocidade: 'Speed',
  Aceleração: 'Acceleration',
  Recuperação: 'Recovery',
  'Largada / Posição': 'Positioning',
  'Passiva (Verde)': 'Passive (Green)',
  'Tática / Debuff': 'Debuff',
  'Aceleração #1 de Pelotão (6º em diante)': 'Acceleration (6th+ Pack)',
  'Aceleração em Sprint/Mile (Top 4)': 'Acceleration · Sprint/Mile (Top 4)',
  'Aceleração na Curva Final (1º lugar)': 'Final Corner Accel (1st)',
  'Aceleração na Curva Final (3º~5º)': 'Final Corner Accel (3rd~5th)',
  'Aceleração na Curva Final (5º~6º)': 'Final Corner Accel (5th~6th)',
  'Aceleração na Curva Final (Top 5)': 'Final Corner Accel (Top 5)',
  'Aceleração na Reta Final (Top 2)': 'Final Straight Accel (Top 2)',
  'Aceleração/Velocidade em Long/Medium': 'Accel / Speed (Medium/Long)',
  'Arrancada na Reta Final (End Closer)': 'Final Straight Spurt (End Closer)',
  'Buff Forte Exclusivo de Dirt': 'Dirt Specialist Buff',
  'Recuperação de Stamina Confiável (Carreira)': 'Stamina Recovery (Career)',
  'Recuperação no Meio da Corrida (Carreira)': 'Mid-Race Recovery (Career)',
  'Velocidade + Recuperação (Top 3)': 'Speed + Recovery (Top 3)',
  'Velocidade de Finalização (Dirt/Mile)': 'Final Spurt Speed (Dirt/Mile)',
  'Velocidade de Meio de Prova (Liderança)': 'Mid-Race Speed (Lead)',
  'Velocidade em Disputa (Curta Distância)': 'Speed in Duel (Sprint)',
  'Velocidade em Ultrapassagem na Curva Final': 'Final Corner Overtake Speed',
  'Velocidade Explosiva na Reta Final': 'Final Straight Speed Burst',
  'Velocidade Máxima após 3 Ultrapassagens': 'Top Speed (3+ Overtakes)',
  'Velocidade na Curva Final (Medium/Long)': 'Final Corner Speed (Medium/Long)',
  'Velocidade na Reta Final': 'Final Straight Speed',
};

export function formatSkillRoleLabel(role) {
  if (!role) return '';
  const trimmed = String(role).trim();
  if (SKILL_ROLE_LABELS[trimmed]) return SKILL_ROLE_LABELS[trimmed];
  return trimmed
    .replace(/\bVelocidade\b/g, 'Speed')
    .replace(/\bAceleração\b/g, 'Acceleration')
    .replace(/\bRecuperação\b/g, 'Recovery')
    .replace(/\bPassiva \(Verde\)/g, 'Passive (Green)')
    .replace(/\bLargada \/ Posição\b/g, 'Positioning')
    .replace(/\bTática \/ Debuff\b/g, 'Debuff');
}

export function resolveStatConfig(stat) {
  const key = String(stat || '').trim().toLowerCase();
  return (
    STAT_CHIP_CONFIG[key] || {
      label: stat || 'Status',
      shortLabel: stat || '—',
      className: 'bg-subsurface text-ink-secondary',
    }
  );
}

export const STAT_METER_CONFIG = {
  speed: {
    name: 'Speed',
    text: 'text-stat-speed-text',
    fill: 'bg-stat-speed-text',
  },
  stamina: {
    name: 'Stamina',
    text: 'text-stat-stamina-text',
    fill: 'bg-stat-stamina-text',
  },
  power: {
    name: 'Power',
    text: 'text-stat-power-text',
    fill: 'bg-stat-power-text',
  },
  guts: {
    name: 'Guts',
    text: 'text-stat-guts-text',
    fill: 'bg-stat-guts-text',
  },
  wisdom: {
    name: 'Wit',
    text: 'text-stat-wit-text',
    fill: 'bg-stat-wit-text',
  },
  wit: {
    name: 'Wit',
    text: 'text-stat-wit-text',
    fill: 'bg-stat-wit-text',
  },
};

export function resolveStatMeterConfig(type) {
  const key = String(type || '').trim().toLowerCase();
  return (
    STAT_METER_CONFIG[key] || {
      name: type || 'Status',
      text: 'text-ink-secondary',
      fill: 'bg-turf-solid',
    }
  );
}

export function computeSegments(value, cap, count = 5) {
  const safeCount = Number.isInteger(count) && count > 0 ? count : 5;
  const numericCap = Number(cap);
  if (!Number.isFinite(numericCap) || numericCap <= 0) {
    return Array(safeCount).fill(0);
  }
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return Array(safeCount).fill(0);
  }
  const ratio = Math.min(1, Math.max(0, numericValue / numericCap));
  const filledUnits = ratio * safeCount;
  return Array.from({ length: safeCount }, (_, idx) => {
    const seg = Math.min(1, Math.max(0, filledUnits - idx));
    return Number(seg.toFixed(6));
  });
}

const STRONG_APTITUDE = {
  tier: 'strong',
  cell: 'bg-turf-bg border-turf text-turf',
  letter: 'text-turf',
};

const MEDIUM_APTITUDE = {
  tier: 'medium',
  cell: 'bg-transparent border-line-strong text-ink-secondary',
  letter: 'text-ink-secondary',
};

const WEAK_APTITUDE = {
  tier: 'weak',
  cell: 'bg-transparent border-line text-ink-muted',
  letter: 'text-ink-muted',
};

export const APTITUDE_STYLES = {
  S: STRONG_APTITUDE,
  A: STRONG_APTITUDE,
  B: MEDIUM_APTITUDE,
  C: MEDIUM_APTITUDE,
  DEFAULT: WEAK_APTITUDE,
};

export function resolveAptitudeStyle(rank) {
  const key = String(rank || '').trim().toUpperCase();
  return APTITUDE_STYLES[key] || APTITUDE_STYLES.DEFAULT;
}

export function getChoiceAptitudeBadgeClass(grade, selected = false) {
  if (selected) {
    return 'bg-turf-on border-turf-on text-ink';
  }
  return resolveAptitudeStyle(grade).cell;
}

export function getNextChoiceIndex(currentIndex, key, total) {
  if (!Number.isInteger(total) || total <= 0) return -1;
  const safeIndex =
    Number.isInteger(currentIndex) && currentIndex >= 0 && currentIndex < total
      ? currentIndex
      : 0;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (safeIndex + 1) % total;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (safeIndex - 1 + total) % total;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return -1;
  }
}

export const PENNANT_TONES = {
  ssr: 'uma-rarity-ssr bg-rarity-ssr-bg text-rarity-ssr-text shadow-paper',
  sr: 'bg-rarity-sr-bg text-rarity-sr-text shadow-paper',
  r: 'bg-rarity-r-bg text-rarity-r-text shadow-paper',
  turf: 'bg-turf-solid text-turf-on',
  sakura: 'bg-sakura-solid text-sakura-on',
  sky: 'bg-sky-solid text-sky-on',
  scenario: 'bg-scn-accent text-scn-accent-on',
};

export const PENNANT_SIZES = {
  xs: 'text-2xs pl-2 pr-3 py-0.5',
  sm: 'text-2xs pl-2.5 pr-4 py-1',
  md: 'text-xs pl-3 pr-5 py-1.5',
};

export const BUTTON_VARIANTS = {
  primary:
    'bg-turf-solid text-turf-on border border-turf-solid border-b-[3px] hover:opacity-95 active:translate-y-[1px] active:border-b',
  secondary:
    'bg-surface text-sakura border-[1.5px] border-sakura border-b-[3px] hover:bg-sakura-bg active:translate-y-[1px] active:border-b',
  tertiary:
    'bg-surface text-ink border border-line-strong border-b-[3px] hover:bg-subsurface active:translate-y-[1px] active:border-b',
  sky:
    'bg-sky-solid text-sky-on border border-sky-solid border-b-[3px] hover:opacity-95 active:translate-y-[1px] active:border-b',
  danger:
    'bg-sakura-solid text-sakura-on border border-sakura-solid border-b-[3px] hover:opacity-95 active:translate-y-[1px] active:border-b',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-subsurface hover:text-ink',
};

export const BUTTON_SIZES = {
  xs: 'min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 text-2xs gap-1',
  sm: 'min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs gap-1.5',
  md: 'min-h-[40px] px-4 py-2 text-ui gap-2',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm gap-2',
};
