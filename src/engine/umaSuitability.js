import metaWeights from '../data/meta_weights.json';
import { RANK_SCORES } from './cardScoring';

export function calculateUmaSuitability(umaInstance, surface, distance) {
  const master = this.repo.getUma(umaInstance.umaId);
  if (!master) return 0;

  const cfg = metaWeights.umaSuitability || {};
  const rankToScore = (rank) => RANK_SCORES[rank] || 10;

  const surfaceScore = rankToScore(master.surfaceAptitude?.[surface]);
  const distanceScore = rankToScore(master.distanceAptitude?.[distance]);

  let baseSuitability =
    distanceScore * (cfg.distanceWeight ?? 0.58) + surfaceScore * (cfg.surfaceWeight ?? 0.42);
  baseSuitability += ((umaInstance.starUnlock || 1) - 1) * (cfg.starUnlockBonus ?? 2.5);
  baseSuitability += ((umaInstance.potentialLevel || 1) - 1) * (cfg.potentialLevelBonus ?? 1.8);

  return Math.min(Math.round(baseSuitability), cfg.maxScore ?? 100);
}
