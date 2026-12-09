import metaWeights from '../data/meta_weights.json';
import { RANK_SCORES } from './cardScoring';

const UPGRADEABLE_RANKS = new Set(['B', 'C', 'D']);

export function getUmaAptitudeGaps(master, surface = 'Turf', distance = 'Mile', style = null) {
  if (!master) return [];
  const gaps = [];
  const distRank = master.distanceAptitude?.[distance] || 'G';
  if (UPGRADEABLE_RANKS.has(distRank)) {
    gaps.push({ category: 'distance', target: distance, rank: distRank });
  }
  const surfRank = master.surfaceAptitude?.[surface] || 'G';
  if (UPGRADEABLE_RANKS.has(surfRank)) {
    gaps.push({ category: 'surface', target: surface, rank: surfRank });
  }
  if (style) {
    const styleRank = master.styleAptitude?.[style] || 'G';
    if (UPGRADEABLE_RANKS.has(styleRank)) {
      gaps.push({ category: 'style', target: style, rank: styleRank });
    }
  }
  return gaps;
}

export function calculateUmaSuitabilityBreakdown(
  umaInstance,
  surface,
  distance,
  styleOrOptions = null
) {
  const master = this.repo.getUma(umaInstance?.umaId);
  if (!master) {
    return {
      surfaceRank: 'G',
      distanceRank: 'G',
      styleRank: null,
      surfaceScore: 10,
      distanceScore: 10,
      styleScore: null,
      starBonus: 0,
      potentialBonus: 0,
      aptitudeGaps: [],
      totalScore: 0,
    };
  }

  const style =
    typeof styleOrOptions === 'string'
      ? styleOrOptions
      : styleOrOptions && typeof styleOrOptions === 'object'
        ? styleOrOptions.style || null
        : null;

  const cfg = metaWeights.umaSuitability || {};
  const rankToScore = (rank) => RANK_SCORES[rank] || 10;

  const surfaceRank = master.surfaceAptitude?.[surface] || 'G';
  const distanceRank = master.distanceAptitude?.[distance] || 'G';
  const styleRank = style ? master.styleAptitude?.[style] || 'G' : null;

  const surfaceScore = rankToScore(surfaceRank);
  const distanceScore = rankToScore(distanceRank);
  const styleScore = style ? rankToScore(styleRank) : null;

  const distW = cfg.distanceWeight ?? 0.58;
  const surfW = cfg.surfaceWeight ?? 0.42;
  const styleW = cfg.styleWeight ?? 0.24;

  let baseSuitability;
  if (style && styleScore !== null) {
    const totalW = Math.max(0.01, distW + surfW + styleW);
    baseSuitability =
      (distanceScore * distW + surfaceScore * surfW + styleScore * styleW) / totalW;
  } else {
    baseSuitability = distanceScore * distW + surfaceScore * surfW;
  }

  const starBonus = ((umaInstance.starUnlock || 1) - 1) * (cfg.starUnlockBonus ?? 2.5);
  const potentialBonus =
    ((umaInstance.potentialLevel || 1) - 1) * (cfg.potentialLevelBonus ?? 1.8);

  const totalScore = Math.min(
    Math.round(baseSuitability + starBonus + potentialBonus),
    cfg.maxScore ?? 100
  );

  return {
    surfaceRank,
    distanceRank,
    styleRank,
    surfaceScore,
    distanceScore,
    styleScore,
    starBonus: Number(starBonus.toFixed(1)),
    potentialBonus: Number(potentialBonus.toFixed(1)),
    aptitudeGaps: getUmaAptitudeGaps(master, surface, distance, style),
    totalScore,
  };
}

export function calculateUmaSuitability(
  umaInstance,
  surface,
  distance,
  styleOrOptions = null
) {
  return calculateUmaSuitabilityBreakdown.call(
    this,
    umaInstance,
    surface,
    distance,
    styleOrOptions
  ).totalScore;
}
