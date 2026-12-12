import { SKILL_OVERRIDES } from '../../data/skillTables';
import { getEvolvedSkillsByName, isNonSkillStatHint } from './classify';
import { evaluateSkillInMetaContext } from './recommend';

export function compareMetaSkills({
  allCards = [],
  ownedCardIds = new Set(),
  distance = 'ALL',
  style = 'ALL',
  rarityFilter = 'ALL',
  roleFilter = 'ALL',
} = {}) {
  const skillMap = new Map();

  if (rarityFilter !== 'EVOLVED') {
    allCards.forEach((card) => {
      if (rarityFilter !== 'ALL' && card.rarity !== rarityFilter) return;
      const goldSkills = card.goldSkillInfo?.goldSkills || [];
      const goldSet = new Set(goldSkills);
      const hints = Array.from(new Set([...(card.hints || []), ...goldSkills])).filter(
        (h) => h && !isNonSkillStatHint(h)
      );
      hints.forEach((skillName) => {
        const isEventGold = goldSet.has(skillName);
        let entry = skillMap.get(skillName);
        if (!entry) {
          const evalMeta = evaluateSkillInMetaContext(skillName, {
            distance,
            style,
            isGoldHint: isEventGold,
          });
          if (!evalMeta || !evalMeta.compatible) return;
          entry = {
            ...evalMeta,
            cards: [],
            rarityCounts: { SSR: 0, SR: 0, R: 0 },
            ownedSourcesCount: 0,
          };
          skillMap.set(skillName, entry);
        }

        entry.cards.push({
          id: card.id,
          name: card.name,
          rarity: card.rarity,
          cardType: card.cardType,
          owned: ownedCardIds.has(card.id),
          isEventGold,
          goldSkillStatus: isEventGold ? card.goldSkillInfo?.goldSkillStatus : null,
        });
        if (card.rarity in entry.rarityCounts) {
          entry.rarityCounts[card.rarity] += 1;
        }
        if (ownedCardIds.has(card.id)) {
          entry.ownedSourcesCount += 1;
        }
      });
    });
  }

  if (rarityFilter === 'ALL') {
    Object.keys(SKILL_OVERRIDES).forEach((skillName) => {
      if (skillMap.has(skillName)) return;
      const evalMeta = evaluateSkillInMetaContext(skillName, { distance, style });
      if (!evalMeta || !evalMeta.compatible) return;
      skillMap.set(skillName, {
        ...evalMeta,
        cards: [],
        rarityCounts: { SSR: 0, SR: 0, R: 0 },
        ownedSourcesCount: 0,
      });
    });
  }

  if (rarityFilter === 'ALL' || rarityFilter === 'EVOLVED') {
    Object.keys(getEvolvedSkillsByName()).forEach((evoName) => {
      if (skillMap.has(evoName)) return;
      const evalMeta = evaluateSkillInMetaContext(evoName, { distance, style });
      if (!evalMeta || !evalMeta.compatible) return;
      skillMap.set(evoName, {
        ...evalMeta,
        cards: [],
        rarityCounts: { SSR: 0, SR: 0, R: 0 },
        ownedSourcesCount: 0,
      });
    });
  }

  const list = Array.from(skillMap.values())
    .filter((item) => roleFilter === 'ALL' || item.role === roleFilter)
    .sort((a, b) => {
      if (b.metaScore !== a.metaScore) return b.metaScore - a.metaScore;
      if (Boolean(b.isEvolved) !== Boolean(a.isEvolved)) return b.isEvolved ? -1 : 1;
      if (b.cards.length !== a.cards.length) return b.cards.length - a.cards.length;
      return a.skillName.localeCompare(b.skillName);
    });

  return list;
}

export function compareTwoSkills(skillAName, skillBName, { distance = 'ALL', style = 'ALL', allCards = [] } = {}) {
  const evalA = evaluateSkillInMetaContext(skillAName, { distance, style });
  const evalB = evaluateSkillInMetaContext(skillBName, { distance, style });
  if (!evalA || !evalB) return null;

  const findSources = (name) =>
    allCards
      .filter(
        (c) =>
          (c.hints || []).includes(name) ||
          (c.goldSkillInfo?.goldSkills || []).includes(name)
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        rarity: c.rarity,
        cardType: c.cardType,
        isEventGold: (c.goldSkillInfo?.goldSkills || []).includes(name),
      }));

  const sourcesA = findSources(skillAName);
  const sourcesB = findSources(skillBName);

  const diff = evalA.metaScore - evalB.metaScore;
  let winner = 'tie';
  if (diff > 0) winner = 'A';
  else if (diff < 0) winner = 'B';

  const summary =
    winner === 'tie'
      ? `Empate técnico (${evalA.metaScore} pts): ambas têm peso equivalente no Meta atual.`
      : winner === 'A'
        ? `${evalA.skillName} vence por +${diff} pts no Meta (${evalA.tier} vs ${evalB.tier}) — ${evalA.reason}`
        : `${evalB.skillName} vence por +${Math.abs(diff)} pts no Meta (${evalB.tier} vs ${evalA.tier}) — ${evalB.reason}`;

  return {
    skillA: { ...evalA, sources: sourcesA },
    skillB: { ...evalB, sources: sourcesB },
    winner,
    diff: Math.abs(diff),
    summary,
  };
}
