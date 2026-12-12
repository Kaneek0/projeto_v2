import { resolveAptitudeStyle } from './ui/uiConfig';

export function getSupportCardLevel(rarity, uncapLevel, customLevel = null) {
  const lb = Math.max(0, Math.min(4, Number(uncapLevel) || 0));
  const base = rarity === 'SSR' ? 30 : rarity === 'SR' ? 25 : 20;
  const lbCap = base + lb * 5;
  const mlbCap = base + 20;
  const parsedCustom =
    customLevel !== undefined && customLevel !== null && customLevel !== ''
      ? Number(customLevel)
      : NaN;
  const level = Number.isFinite(parsedCustom)
    ? Math.max(1, Math.min(lbCap, Math.round(parsedCustom)))
    : lbCap;
  return {
    level,
    lbCap,
    maxLevel: mlbCap,
  };
}

export function formatUncapLabel(uncapLevel) {
  const lb = Math.max(0, Math.min(4, Number(uncapLevel) || 0));
  return lb === 4 ? 'MLB' : `${lb}LB`;
}

export function getRarityBadgeClass(rarity) {
  if (rarity === 'SSR') {
    return 'uma-rarity-ssr bg-rarity-ssr-bg text-rarity-ssr-text border border-rarity-ssr-border';
  }
  if (rarity === 'SR') {
    return 'bg-rarity-sr-bg text-rarity-sr-text border border-rarity-sr-border';
  }
  return 'bg-rarity-r-bg text-rarity-r-text border border-rarity-r-border';
}

export function getUmaStatsAtStar(master, starLevel) {
  const byStar = master?.baseStatsByStar;
  if (!byStar) return null;
  const key = String(Math.max(Number(starLevel) || master?.baseRarity || 1, master?.baseRarity || 1));
  return byStar[key] || byStar[String(master?.baseRarity)] || byStar['3'] || byStar['4'] || null;
}

export function getAptitudeBadgeStyle(rank) {
  return resolveAptitudeStyle(rank).cell;
}

export function getAptitudeLetterClass(rank) {
  return resolveAptitudeStyle(rank).letter;
}
