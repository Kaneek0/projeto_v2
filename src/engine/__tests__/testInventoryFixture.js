/**
 * Fixture determinística de inventário de teste realista:
 * 26 Umas e 199 Cartas de Suporte (espelho de realInventoryBugsB1B8.test.jsx).
 */
export function buildRealTestInventory(repo) {
  const allUmas = repo.getAllUmas();
  const allCards = repo.getAllSupportCards();

  const ownedUmas = allUmas.slice(0, 26).map((u, idx) => ({
    umaId: u.id,
    starUnlock: Math.max(u.baseRarity || 1, idx % 3 === 0 ? 4 : 3),
    potentialLevel: (idx % 4) + 2,
  }));

  if (!ownedUmas.some((u) => u.umaId === 'uma_100701')) {
    ownedUmas[0] = { umaId: 'uma_100701', starUnlock: 4, potentialLevel: 2 };
  }

  const ownedCards = allCards.slice(0, 199).map((c, idx) => ({
    cardId: c.id,
    uncapLevel: idx % 2 === 0 ? 4 : idx % 4,
    cardLevel:
      (c.rarity === 'SSR' ? 30 : c.rarity === 'SR' ? 25 : 20) +
      (idx % 2 === 0 ? 4 : idx % 4) * 5,
  }));

  return { ownedUmas, ownedCards, ownedParents: [] };
}

const RANK_SCORE = { S: 7, A: 6, B: 5, C: 4, D: 3, E: 2, F: 1, G: 0 };

/**
 * Seleciona uma Uma representativa e determinística do inventário para o par (distância, estilo).
 */
export function pickRepresentativeUma(repo, ownedUmas, distance, style) {
  let best = ownedUmas[0];
  let bestScore = -1;

  for (const inst of ownedUmas) {
    const uma = repo.getUma(inst.umaId);
    if (!uma) continue;
    const distScore = RANK_SCORE[uma.distanceAptitude?.[distance]] ?? 0;
    const styleScore = RANK_SCORE[uma.styleAptitude?.[style]] ?? 0;
    const turfScore = RANK_SCORE[uma.surfaceAptitude?.Turf] ?? 0;
    const composite = distScore * 100 + styleScore * 10 + turfScore;
    if (composite > bestScore) {
      bestScore = composite;
      best = inst;
    }
  }

  return best;
}
