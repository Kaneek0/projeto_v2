import metaWeights from '../data/meta_weights.json';
import supportUniqueEffectsData from '../data/support_unique_effects.json';
import {
  analyzeCardBestSkills,
  evaluateSkillInMetaContext,
  scoreCardSkillSynergy,
} from './SkillRecommender';

export const RANK_SCORES = { S: 100, A: 90, B: 70, C: 50, D: 30, E: 20, F: 15, G: 10 };

const GROUP_CARD_MEMBERS_BY_ID = {
  card_30081: [
    'special week',
    'silence suzuka',
    'narita brian',
    'mejiro mcqueen',
    'winning ticket',
    'rice shower',
  ],
  card_30067: ['symboli rudolf', 'tokai teio', 'tsurumaru tsuyoshi'],
};

const GROUP_CARD_MEMBERS_BY_NAME = {
  'team sirius': GROUP_CARD_MEMBERS_BY_ID.card_30081,
  "the throne's assemblage": GROUP_CARD_MEMBERS_BY_ID.card_30067,
  'heirs to the throne': GROUP_CARD_MEMBERS_BY_ID.card_30067,
};

export function normalizeCharacterKey(name) {
  return String(name || '')
    .replace(/\s*\((SSR|SR|R)\)\s*$/i, '')
    .replace(/[.']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function getUmaCharacterKey(uma) {
  return normalizeCharacterKey(uma?.name);
}

const CARD_CHAR_KEYS_CACHE = new WeakMap();

export function getCardCharacterKeys(card) {
  if (!card) return [];
  if (typeof card === 'object') {
    const cached = CARD_CHAR_KEYS_CACHE.get(card);
    if (cached) return cached;
  }
  let keys;
  const byId = GROUP_CARD_MEMBERS_BY_ID[card.id];
  if (byId) {
    keys = byId.map((n) => normalizeCharacterKey(n)).filter(Boolean);
  } else {
    const rawBaseName = String(card.name || '')
      .replace(/\s*\((SSR|SR|R)\)\s*$/i, '')
      .trim()
      .toLowerCase();
    const byName = GROUP_CARD_MEMBERS_BY_NAME[rawBaseName];
    if (byName) {
      keys = byName.map((n) => normalizeCharacterKey(n)).filter(Boolean);
    } else {
      const baseKey = normalizeCharacterKey(card.name);
      keys = baseKey ? [baseKey] : [];
    }
  }
  if (typeof card === 'object') {
    CARD_CHAR_KEYS_CACHE.set(card, keys);
  }
  return keys;
}

export function cardConflictsWithUsedChars(card, usedCharKeys) {
  return getCardCharacterKeys(card).some((k) => usedCharKeys.has(k));
}

export function markCardCharsUsed(card, usedCharKeys) {
  getCardCharacterKeys(card).forEach((k) => usedCharKeys.add(k));
}

export function getCardPowerBreakdown(cardInstance, distance, uma = null, options = {}) {
  const cardData = this.repo.getSupportCard(cardInstance.cardId);
  const emptyStats = {
    friendshipBonus: 0,
    specialtyRate: 0,
    trainingBonus: 0,
    moodEffect: 0,
    initialStatGauge: 0,
    hintLevelBonus: 0,
    raceBonus: 0,
    fanBonus: 0,
    skillPointBonus: 0,
    statBonus: {},
    statBonusEntries: [],
    energyCostReduction: 0,
    failureProtection: 0,
    eventRecovery: 0,
    eventEffectiveness: 0,
    witFriendshipRecovery: 0,
  };
  if (!cardData) {
    return { powerScore: 0, stats: emptyStats, contributions: {} };
  }

  const lb = Math.max(0, Math.min(4, Number(cardInstance.uncapLevel ?? 4) || 0));
  const lbEffect =
    cardData.effectsByLB?.[String(lb)] ||
    cardData.effectsByLB?.[lb] ||
    cardData.effectsByLB?.['0'] ||
    cardData.effectsByLB?.[0] ||
    {};

  const multipliers = metaWeights.cardWeightMultipliers || {};
  const byDistStyle = options.style
    ? (metaWeights.statPriorityByDistanceAndStyle?.[distance] || {})[options.style]
    : null;
  const distanceStatWeights =
    byDistStyle ||
    metaWeights.statPriorityByDistance[distance] ||
    metaWeights.statPriorityByDistance['Mile'];

  const scenarioMultCfg =
    (options.scenarioId && (metaWeights.scenarioMultipliersByScenario || {})[options.scenarioId]) ||
    {};
  const goalMultCfg =
    (metaWeights.goalModeMultipliers || {})[options.goalMode || 'career'] || {};

  const statBonus = { ...(lbEffect.statBonus || {}) };
  const stats = {
    friendshipBonus: Number(lbEffect.friendshipBonus) || 0,
    specialtyRate: Number(lbEffect.specialtyRate) || 0,
    trainingBonus: Number(lbEffect.trainingBonus) || 0,
    moodEffect: Number(lbEffect.moodEffect) || 0,
    initialStatGauge: Number(lbEffect.initialStatGauge) || 0,
    hintLevelBonus: Number(lbEffect.hintLevelBonus) || 0,
    raceBonus: Number(lbEffect.raceBonus) || 0,
    fanBonus: Number(lbEffect.fanBonus) || 0,
    skillPointBonus: Number(lbEffect.skillPointBonus) || 0,
    statBonus,
    statBonusEntries: [],
    energyCostReduction: Number(lbEffect.energyCostReduction) || 0,
    failureProtection: Number(lbEffect.failureProtection) || 0,
    eventRecovery: Number(lbEffect.eventRecovery) || 0,
    eventEffectiveness: Number(lbEffect.eventEffectiveness) || 0,
    witFriendshipRecovery: Number(lbEffect.witFriendshipRecovery) || 0,
  };

  // Aplica Unique Effects condicionais/escaláveis com fator de uptime configurável em meta_weights.json
  const uniqueCfg = supportUniqueEffectsData?.cards?.[cardData.id] || null;
  let uniqueEffectApplied = null;
  if (uniqueCfg && uniqueCfg.effects) {
    const levelCfgPre = metaWeights.levelScaling || {};
    const baseByRarityPre = levelCfgPre.baseLevelByRarity || {};
    const baseLv =
      cardData.rarity === 'SSR'
        ? baseByRarityPre.SSR ?? 30
        : cardData.rarity === 'SR'
          ? baseByRarityPre.SR ?? 25
          : baseByRarityPre.R ?? 20;
    const lbCapLv = baseLv + lb * (levelCfgPre.levelPerLB ?? 5);
    const effectiveLv =
      cardInstance.cardLevel !== undefined && cardInstance.cardLevel !== null
        ? Math.max(1, Math.min(lbCapLv, Number(cardInstance.cardLevel) || lbCapLv))
        : lbCapLv;
    const unlockLv = Number(uniqueCfg.unlockLevel ?? cardData.uniqueEffect?.unlockLevel ?? 30);

    if (effectiveLv >= unlockLv) {
      const uptimeMap = metaWeights.uniqueEffectUptime || {};
      const uptime = Number(uptimeMap[uniqueCfg.uptimeKey] ?? uptimeMap.default ?? 0.8);
      const round1 = (n) => Math.round(n * 10) / 10;
      for (const [k, rawVal] of Object.entries(uniqueCfg.effects)) {
        if (k === 'statBonus' && rawVal && typeof rawVal === 'object') {
          for (const [sKey, sVal] of Object.entries(rawVal)) {
            statBonus[sKey] = round1((Number(statBonus[sKey]) || 0) + (Number(sVal) || 0) * uptime);
          }
        } else if (k in stats && typeof stats[k] === 'number') {
          stats[k] = round1(stats[k] + (Number(rawVal) || 0) * uptime);
        }
      }
      uniqueEffectApplied = {
        conditionType: uniqueCfg.conditionType || uniqueCfg.uptimeKey || 'conditional',
        uptime,
      };
    }
  }

  stats.statBonusEntries = Object.entries(statBonus).filter(([, val]) => (Number(val) || 0) > 0);

  const alignmentCfg = metaWeights.cardAlignment || {};
  const rarityMults = metaWeights.rarityMultipliers || {};
  const levelCfg = metaWeights.levelScaling || {};

  const hintMult =
    (multipliers.hintLevelBonus || 4.2) *
    (scenarioMultCfg.hintMultFactor ?? 1.0) *
    (goalMultCfg.hintMultFactor ?? 1.0);
  const raceMult =
    (multipliers.raceBonus || 1.5) *
    (scenarioMultCfg.raceMultFactor ?? 1.0) *
    (goalMultCfg.raceMultFactor ?? 1.0);
  const fanMult =
    (multipliers.fanBonus || 0.35) * (scenarioMultCfg.fanMultFactor ?? 1.0);
  const spMult =
    (multipliers.skillPointBonus || 9.0) *
    (scenarioMultCfg.spMultFactor ?? 1.0) *
    (goalMultCfg.spMultFactor ?? 1.0);

  const friendshipPts = stats.friendshipBonus * (multipliers.friendshipBonus || 1.35);
  const specialtyPts = stats.specialtyRate * (multipliers.specialtyRate || 0.85);
  const trainingPts = stats.trainingBonus * (multipliers.trainingBonus || 2.2);
  const moodPts = stats.moodEffect * (multipliers.moodEffect || 0.48);
  const initialGaugePts = stats.initialStatGauge * (multipliers.initialStatGauge || 0.65);
  const hintLevelPts = stats.hintLevelBonus * hintMult;
  const racePts = stats.raceBonus * raceMult;
  const fanPts = stats.fanBonus * fanMult;
  const spPts = stats.skillPointBonus * spMult;

  let statBonusPts = 0;
  const statBonusPerPoint = multipliers.statBonusPerPoint || 15;
  const defaultStatBonusWeight = alignmentCfg.defaultStatBonusWeight ?? 0.5;
  stats.statBonusEntries.forEach(([stat, bonus]) => {
    const weight = distanceStatWeights[stat] || defaultStatBonusWeight;
    statBonusPts += (Number(bonus) || 0) * weight * statBonusPerPoint;
  });

  const passivePts =
    stats.energyCostReduction * (multipliers.energyCostReduction || 0.85) +
    stats.failureProtection * (multipliers.failureProtection || 0.5) +
    stats.eventRecovery * (multipliers.eventRecovery || 0.28) +
    stats.eventEffectiveness * (multipliers.eventEffectiveness || 0.22) +
    stats.witFriendshipRecovery * (multipliers.witFriendshipRecovery || 1.5);

  let score =
    friendshipPts +
    specialtyPts +
    trainingPts +
    moodPts +
    initialGaugePts +
    hintLevelPts +
    racePts +
    fanPts +
    spPts +
    statBonusPts +
    passivePts;

  // Card type alignment with distance & Uma stat gains
  const typeWeight =
    cardData.cardType === 'Friend' || cardData.cardType === 'Group'
      ? alignmentCfg.friendOrGroupWeight ?? 0.72
      : distanceStatWeights[cardData.cardType] || (alignmentCfg.defaultStatWeight ?? 0.65);
  score *= (alignmentCfg.baseFactor ?? 0.88) + typeWeight * (alignmentCfg.weightFactor ?? 0.18);

  if (uma?.statGains && cardData.cardType in uma.statGains) {
    const gain = Number(uma.statGains[cardData.cardType]) || 0;
    score += gain * (alignmentCfg.umaStatGainBonus ?? 0.6);
  }

  if (cardData.rarity === 'SSR') {
    const ssrByLB = Array.isArray(rarityMults.ssrByLB) ? rarityMults.ssrByLB : null;
    score *= ssrByLB && ssrByLB[lb] !== undefined ? ssrByLB[lb] : rarityMults.SSR ?? 1.15;
  } else if (cardData.rarity === 'SR') score *= rarityMults.SR ?? 1.0;
  else score *= rarityMults.R ?? 0.85;

  if (cardInstance.cardLevel !== undefined && cardInstance.cardLevel !== null) {
    const baseByRarity = levelCfg.baseLevelByRarity || {};
    const base =
      cardData.rarity === 'SSR'
        ? baseByRarity.SSR ?? 30
        : cardData.rarity === 'SR'
          ? baseByRarity.SR ?? 25
          : baseByRarity.R ?? 20;
    const lbCap = base + lb * (levelCfg.levelPerLB ?? 5);
    const clampedLv = Math.max(1, Math.min(lbCap, Number(cardInstance.cardLevel) || lbCap));
    const levelRatio = lbCap > 1 ? (clampedLv - 1) / (lbCap - 1) : 1;
    const levelFactor =
      (levelCfg.minLevelFactor ?? 0.45) + (levelCfg.rangeLevelFactor ?? 0.55) * levelRatio;
    score *= levelFactor;
  }

  return {
    powerScore: Math.round(score),
    uncapLevel: lb,
    stats,
    uniqueEffectApplied,
    contributions: {
      friendship: Math.round(friendshipPts),
      specialty: Math.round(specialtyPts),
      training: Math.round(trainingPts),
      mood: Math.round(moodPts),
      initialGauge: Math.round(initialGaugePts),
      hintLevel: Math.round(hintLevelPts),
      raceAndFan: Math.round(racePts + fanPts),
      statAndSp: Math.round(statBonusPts + spPts),
      passives: Math.round(passivePts),
    },
  };
}

export function calculateCardPowerScore(cardInstance, distance, uma = null, options = {}) {
  return this.getCardPowerBreakdown(cardInstance, distance, uma, options).powerScore;
}

export function evaluateCardEventsAndEnergy(master, uncapLevel = 4, options = {}) {
  const { distance = 'ALL', style = 'ALL' } = options || {};
  const defaultGoldInfo = {
    goldSkills: [],
    goldSkillStatus: 'none',
    isGoldRng: false,
    isGoldGuaranteed: false,
    hintLevelVaries: false,
    chainBreakRisk: false,
    fallbackWhiteSkills: [],
    summaryNote: '',
  };
  const defaultGoldTradeoff = {
    hasGold: false,
    isRng: false,
    goldSkillStatus: 'none',
    bestGoldSkillName: null,
    bestGoldMetaScore: 0,
    bestGoldTier: null,
    bestGoldCompatible: false,
    worthDespiteRng: false,
    verdictLabel: 'Sem Gold Skill',
    verdictNote: '',
  };
  const empty = {
    eventEnergyScore: 45,
    goldSkillScoreDelta: 0,
    statusKey: 'no_data',
    statusLabel: 'Sem Eventos Mapeados',
    tone: 'slate',
    hasGuaranteedLoss: false,
    hasOptionalLoss: false,
    losesEnergy: false,
    goldSkillInfo: defaultGoldInfo,
    goldTradeoff: defaultGoldTradeoff,
    passives: {
      eventRecovery: 0,
      eventEffectiveness: 0,
      failureProtection: 0,
      energyCostReduction: 0,
      witFriendshipRecovery: 0,
      moodEffect: 0,
      skillPointBonus: 0,
    },
    summary: {
      eventCount: 0,
      hasGuaranteedLoss: false,
      hasOptionalLoss: false,
      guaranteedLossCount: 0,
      optionalLossCount: 0,
      worstEnergyLoss: 0,
      bestEnergyGain: 0,
      totalBestEnergy: 0,
      moodBoostEvents: 0,
      maxEnergyEvents: 0,
      safeRecoveryCount: 0,
    },
    events: [],
    highlights: [],
  };
  if (!master) return empty;

  const lb = Math.max(0, Math.min(4, Number(uncapLevel ?? 4) || 0));
  const lbStats =
    master.effectsByLB?.[String(lb)] ||
    master.effectsByLB?.[lb] ||
    master.effectsByLB?.['4'] ||
    master.effectsByLB?.['0'] ||
    {};

  const passives = {
    eventRecovery: Number(lbStats.eventRecovery) || 0,
    eventEffectiveness: Number(lbStats.eventEffectiveness) || 0,
    failureProtection: Number(lbStats.failureProtection) || 0,
    energyCostReduction: Number(lbStats.energyCostReduction) || 0,
    witFriendshipRecovery: Number(lbStats.witFriendshipRecovery) || 0,
    moodEffect: Number(lbStats.moodEffect) || 0,
    skillPointBonus: Number(lbStats.skillPointBonus) || 0,
  };

  const events = Array.isArray(master.events) ? master.events : [];
  const goldSkillInfo = master.goldSkillInfo
    ? { ...defaultGoldInfo, ...master.goldSkillInfo }
    : defaultGoldInfo;

  let guaranteedLossCount = 0;
  let optionalLossCount = 0;
  let worstEnergyLoss = 0;
  let bestEnergyGain = 0;
  let totalBestEnergy = 0;
  let moodBoostEvents = 0;
  let maxEnergyEvents = 0;
  let safeRecoveryCount = 0;

  events.forEach((ev) => {
    const choices = Array.isArray(ev.choices) ? ev.choices : [];
    if (choices.length === 0) return;

    const groups = new Map();
    choices.forEach((ch) => {
      const baseOpt = String(ch.option || 'Única').replace(/\s*\(RNG \d+\/\d+\)$/i, '');
      if (!groups.has(baseOpt)) groups.set(baseOpt, []);
      groups.get(baseOpt).push(ch);
    });

    const groupArrs = Array.from(groups.values());
    const everyChoiceLoses = groupArrs.every((arr) =>
      arr.every((ch) => (Number(ch.energy) || 0) < 0)
    );
    const minE = Math.min(...choices.map((ch) => Number(ch.energy) || 0));
    const maxE = Math.max(...choices.map((ch) => Number(ch.energy) || 0));

    if (everyChoiceLoses) guaranteedLossCount += 1;
    else if (minE < 0) optionalLossCount += 1;

    if (minE < worstEnergyLoss) worstEnergyLoss = minE;
    if (maxE > bestEnergyGain) bestEnergyGain = maxE;
    if (maxE > 0) {
      totalBestEnergy += maxE;
      safeRecoveryCount += 1;
    }
    if (choices.some((ch) => (Number(ch.mood) || 0) > 0)) moodBoostEvents += 1;
    if (choices.some((ch) => (Number(ch.maxEnergy) || 0) > 0)) maxEnergyEvents += 1;
  });

  const summary = {
    eventCount: events.length,
    hasGuaranteedLoss: guaranteedLossCount > 0,
    hasOptionalLoss: optionalLossCount > 0,
    guaranteedLossCount,
    optionalLossCount,
    worstEnergyLoss,
    bestEnergyGain,
    totalBestEnergy,
    moodBoostEvents,
    maxEnergyEvents,
    safeRecoveryCount,
  };

  let statusKey = 'no_data';
  let statusLabel = 'Sem Eventos Mapeados';
  let tone = 'slate';

  if (summary.hasGuaranteedLoss) {
    statusKey = 'guaranteed_loss';
    statusLabel = 'Perde Energia (Evento Fixo)';
    tone = 'rose';
  } else if (summary.hasOptionalLoss) {
    statusKey = 'optional_loss';
    statusLabel =
      bestEnergyGain > 0 ? 'Escolha Opcional (Pode Evitar Perda)' : 'Tem Escolha que Perde Energia';
    tone = 'amber';
  } else if (
    bestEnergyGain > 0 ||
    passives.witFriendshipRecovery > 0 ||
    passives.eventRecovery > 0
  ) {
    statusKey = 'no_loss_recovery';
    statusLabel = 'Sem Perda · Recupera Energia';
    tone = 'emerald';
  } else if (events.length > 0) {
    statusKey = 'no_loss_safe';
    statusLabel = 'Sem Perda de Energia';
    tone = 'sky';
  }

  let score = 45;
  score += Math.min(28, Math.max(0, totalBestEnergy) * 0.75);
  score += safeRecoveryCount * 4;
  score += Math.min(16, moodBoostEvents * 5);
  score += Math.min(10, maxEnergyEvents * 5);
  score += passives.eventRecovery * 0.55;
  score += passives.eventEffectiveness * 0.35;
  score += passives.energyCostReduction * 1.4;
  score += passives.failureProtection * 0.7;
  score += passives.witFriendshipRecovery * 3.5;

  if (summary.hasGuaranteedLoss) {
    score -= Math.min(26, Math.abs(worstEnergyLoss) * 1.05 + guaranteedLossCount * 4);
  } else if (summary.hasOptionalLoss) {
    score -= Math.min(9, Math.abs(worstEnergyLoss) * 0.35);
  }

  const evaluatedGolds = (goldSkillInfo.goldSkills || [])
    .map((name) =>
      evaluateSkillInMetaContext(name, {
        distance,
        style,
        isGoldHint: true,
      })
    )
    .sort((a, b) => (b.effectiveScore || b.metaScore) - (a.effectiveScore || a.metaScore));
  const bestGoldSkill = evaluatedGolds[0] || null;
  const bestGoldMetaScore = bestGoldSkill?.metaScore || 0;

  let goldSkillScoreDelta = 0;
  if (goldSkillInfo.goldSkillStatus === 'guaranteed') {
    const strengthBonus = bestGoldMetaScore >= 98 ? 5 : bestGoldMetaScore >= 90 ? 2 : 0;
    goldSkillScoreDelta = (goldSkillInfo.hintLevelVaries ? 12 : 14) + strengthBonus;
  } else if (goldSkillInfo.goldSkillStatus === 'rng_skill') {
    // Risk-vs-reward: S+/S RNG gold skills keep most of their value on the balance
    const rewardOffset =
      bestGoldMetaScore >= 98
        ? 11
        : bestGoldMetaScore >= 90
          ? 8
          : bestGoldMetaScore >= 84
            ? 4
            : 0;
    goldSkillScoreDelta = -14 + rewardOffset;
  } else if (goldSkillInfo.goldSkillStatus === 'rng_chain_and_skill') {
    const rewardOffset =
      bestGoldMetaScore >= 96
        ? 14
        : bestGoldMetaScore >= 90
          ? 11
          : bestGoldMetaScore >= 84
            ? 5
            : 0;
    goldSkillScoreDelta = -22 + rewardOffset;
  }
  score += goldSkillScoreDelta;

  const isRngGold =
    goldSkillInfo.goldSkillStatus === 'rng_skill' ||
    goldSkillInfo.goldSkillStatus === 'rng_chain_and_skill';
  const worthDespiteRng = isRngGold && bestGoldMetaScore >= 90;
  const goldTradeoff = {
    hasGold: goldSkillInfo.goldSkills.length > 0,
    isRng: isRngGold,
    goldSkillStatus: goldSkillInfo.goldSkillStatus,
    bestGoldSkillName: bestGoldSkill?.skillName || goldSkillInfo.goldSkills[0] || null,
    bestGoldMetaScore,
    bestGoldTier: bestGoldSkill?.tier || null,
    bestGoldCompatible: Boolean(bestGoldSkill?.compatible),
    worthDespiteRng,
    verdictLabel:
      goldSkillInfo.goldSkills.length === 0
        ? 'Sem Gold Skill'
        : !isRngGold
          ? goldSkillInfo.hintLevelVaries
            ? 'Gold Garantida (Hint ±)'
            : 'Gold 100% Garantida'
          : worthDespiteRng
            ? `RNG · Gold Tier ${bestGoldSkill.tier} Compensa`
            : goldSkillInfo.goldSkillStatus === 'rng_chain_and_skill'
              ? 'Alto RNG (Cadeia + Gold)'
              : 'RNG na Gold Skill',
    verdictNote:
      goldSkillInfo.goldSkills.length === 0
        ? ''
        : !isRngGold
          ? `${bestGoldSkill?.skillName || goldSkillInfo.goldSkills[0]} garantida nos eventos sem depender de RNG.`
          : worthDespiteRng
            ? `${bestGoldSkill.skillName} (Tier ${bestGoldSkill.tier}, ${bestGoldMetaScore} pts) depende de RNG, mas seu alto impacto coloca a carta na balança.`
            : `${bestGoldSkill?.skillName || goldSkillInfo.goldSkills[0]} (${bestGoldSkill?.tier || 'B'}) depende de RNG — avalie se os status de treino justificam o risco.`,
  };

  const eventEnergyScore = Math.max(5, Math.min(150, Math.round(score)));

  const highlights = [];
  if (goldSkillInfo.goldSkills.length > 0 && goldSkillInfo.summaryNote) {
    highlights.push(goldSkillInfo.summaryNote);
  }
  if (worthDespiteRng && goldTradeoff.verdictNote) {
    highlights.push(`Balança Risco x Recompensa: ${goldTradeoff.verdictNote}`);
  }
  if (events.length > 0 && !summary.hasGuaranteedLoss && !summary.hasOptionalLoss) {
    highlights.push('Nenhuma escolha obrigatória dos eventos drena energia');
  } else if (summary.hasGuaranteedLoss) {
    highlights.push(`Evento obrigatório consome até ${worstEnergyLoss} Energia`);
  } else if (summary.hasOptionalLoss) {
    highlights.push(`Há opção que consome ${worstEnergyLoss} Energia (pode ser evitada)`);
  }

  if (totalBestEnergy > 0) {
    highlights.push(`Recupera até +${totalBestEnergy} Energia somando eventos`);
  }
  if (moodBoostEvents > 0) {
    highlights.push(`Eleva Humor em ${moodBoostEvents} evento(s)`);
  }
  if (maxEnergyEvents > 0) {
    highlights.push(`Aumenta Energia Máxima em ${maxEnergyEvents} evento(s)`);
  }
  if (passives.energyCostReduction > 0) {
    highlights.push(`Redução de custo de energia (-${passives.energyCostReduction}%)`);
  }
  if (passives.failureProtection > 0) {
    highlights.push(`Proteção contra falha de treino (${passives.failureProtection}%)`);
  }
  if (passives.eventRecovery > 0) {
    highlights.push(`Recuperação extra em eventos (+${passives.eventRecovery}%)`);
  }
  if (passives.witFriendshipRecovery > 0) {
    highlights.push(`Treino de Wit Friendship recupera +${passives.witFriendshipRecovery} Energia`);
  }

  return {
    eventEnergyScore,
    goldSkillScoreDelta,
    statusKey,
    statusLabel,
    tone,
    hasGuaranteedLoss: summary.hasGuaranteedLoss,
    hasOptionalLoss: summary.hasOptionalLoss,
    losesEnergy: summary.hasGuaranteedLoss,
    goldSkillInfo,
    goldTradeoff,
    passives,
    summary,
    events,
    highlights,
  };
}

export function evaluateCardComplete(
  cardId,
  {
    distance = 'Mile',
    style = 'ALL',
    ownedCards = [],
    scenarioId = null,
    goalMode = 'career',
    uncapOverride = null,
  } = {}
) {
  const master = this.repo.getSupportCard(cardId);
  if (!master) return null;

  const owned = (ownedCards || []).find((c) => c.cardId === cardId) || null;
  const hasOverride = uncapOverride !== null && uncapOverride !== undefined;
  const effectiveUncap = hasOverride
    ? Math.max(0, Math.min(4, Number(uncapOverride) || 0))
    : owned
      ? owned.uncapLevel
      : 4;
  const effectiveLevel = hasOverride ? undefined : owned?.cardLevel;

  const powerBreakdown = this.getCardPowerBreakdown(
    { cardId, uncapLevel: effectiveUncap, cardLevel: effectiveLevel },
    distance,
    null,
    { scenarioId, goalMode, style: style === 'ALL' ? null : style }
  );
  const powerScore = powerBreakdown.powerScore;
  const skillAnalysis = analyzeCardBestSkills(master, { distance, style });
  const eventEval = this.evaluateCardEventsAndEnergy(master, effectiveUncap, {
    distance,
    style,
  });

  const baseTradeoff = eventEval.goldTradeoff;
  const highPowerOverridesRng =
    baseTradeoff.isRng &&
    !baseTradeoff.worthDespiteRng &&
    master.rarity === 'SSR' &&
    baseTradeoff.bestGoldMetaScore >= 84 &&
    powerScore >= 175;
  const goldTradeoff = highPowerOverridesRng
    ? {
        ...baseTradeoff,
        worthDespiteRng: true,
        verdictLabel: `RNG · Poder + Gold ${baseTradeoff.bestGoldTier} Compensam`,
        verdictNote: `${baseTradeoff.bestGoldSkillName} (Tier ${baseTradeoff.bestGoldTier}) depende de RNG, mas combinada ao alto poder de treino (${powerScore} pts) ainda vale considerar.`,
      }
    : baseTradeoff;
  eventEval.goldTradeoff = goldTradeoff;

  const bestSkillScore = skillAnalysis?.bestSkill?.metaScore || 0;
  const avgSkillScore = skillAnalysis?.avgSkillScore || 0;
  const isSupportUtility = master.cardType === 'Friend' || master.cardType === 'Group';
  const skillContribution = isSupportUtility
    ? Math.max(55, bestSkillScore * 1.35 + avgSkillScore * 0.45)
    : bestSkillScore * 1.35 + avgSkillScore * 0.45;

  const overallScore = Math.round(
    powerScore * 0.55 + skillContribution + eventEval.eventEnergyScore * 1.25
  );

  return {
    cardId,
    master,
    owned,
    effectiveUncap,
    effectiveLevel,
    powerScore,
    powerBreakdown,
    skillAnalysis,
    bestSkillScore,
    avgSkillScore,
    eventEval,
    goldTradeoff,
    overallScore,
    explanation: {
      breakdown: {
        training: Math.round(powerScore * 0.55),
        skills: Math.round(skillContribution),
        events: Math.round(eventEval.eventEnergyScore * 1.25),
      },
      totalScore: overallScore,
    },
  };
}

export function rankCardsByEventsAndCondition({
  distance = 'Mile',
  style = 'ALL',
  conditionFilter = 'overall',
  rarityFilter = 'ALL',
  typeFilter = 'ALL',
  ownedCards = [],
} = {}) {
  const allCards = this.repo.getAllSupportCards();

  const evaluated = allCards
    .filter((c) => (rarityFilter === 'ALL' ? true : c.rarity === rarityFilter))
    .filter((c) => (typeFilter === 'ALL' ? true : c.cardType === typeFilter))
    .map((c) => this.evaluateCardComplete(c.id, { distance, style, ownedCards }))
    .filter(Boolean);

  const filtered = evaluated.filter((item) => {
    const ev = item.eventEval;
    if (conditionFilter === 'no_loss') {
      return ev.events.length > 0 && !ev.hasGuaranteedLoss && !ev.hasOptionalLoss;
    }
    if (conditionFilter === 'guaranteed_gold') {
      return ev.goldSkillInfo?.isGoldGuaranteed === true;
    }
    if (conditionFilter === 'no_guaranteed_loss') {
      return !ev.hasGuaranteedLoss;
    }
    if (conditionFilter === 'recovery') {
      return (
        ev.summary.bestEnergyGain > 0 ||
        ev.passives.witFriendshipRecovery > 0 ||
        ev.passives.eventRecovery > 0
      );
    }
    if (conditionFilter === 'safe_cost') {
      return (
        ev.passives.energyCostReduction > 0 ||
        ev.passives.failureProtection > 0 ||
        ev.passives.witFriendshipRecovery > 0 ||
        ev.passives.eventRecovery > 0 ||
        ev.summary.moodBoostEvents > 0
      );
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (conditionFilter === 'no_loss' || conditionFilter === 'guaranteed_gold') {
      return (
        b.overallScore +
        b.eventEval.eventEnergyScore * 0.75 -
        (a.overallScore + a.eventEval.eventEnergyScore * 0.75)
      );
    }
    if (conditionFilter === 'recovery') {
      const aVal = a.eventEval.eventEnergyScore * 1.9 + a.powerScore * 0.35 + a.bestSkillScore * 0.6;
      const bVal = b.eventEval.eventEnergyScore * 1.9 + b.powerScore * 0.35 + b.bestSkillScore * 0.6;
      return bVal - aVal;
    }
    if (conditionFilter === 'safe_cost') {
      const scoreSafe = (item) => {
        const p = item.eventEval.passives;
        return (
          p.energyCostReduction * 5 +
          p.failureProtection * 3 +
          p.eventRecovery * 1.8 +
          p.witFriendshipRecovery * 6 +
          item.eventEval.eventEnergyScore * 1.2 +
          item.overallScore * 0.35
        );
      };
      return scoreSafe(b) - scoreSafe(a);
    }
    return b.overallScore - a.overallScore;
  });

  return filtered;
}

export function scoreCardForBuild(
  cardInstance,
  master,
  {
    distance,
    style,
    surface,
    uma,
    goalMode = 'career',
    scenarioId = null,
    targetStamina = null,
    opponentContext = null,
    memoCache = null,
  }
) {
  const oppKey = opponentContext
    ? `${opponentContext.distance || ''}:${Array.isArray(opponentContext.styles) ? opponentContext.styles.join(',') : ''}`
    : '';
  const lbKey = cardInstance?.uncapLevel ?? 4;
  const lvKey = cardInstance?.cardLevel ?? 'max';
  const umaKey = uma?.id ?? 'none';
  const fullKey = memoCache
    ? `${cardInstance.cardId}|${lbKey}|${lvKey}|${distance}|${style}|${surface}|${umaKey}|${goalMode}|${scenarioId ?? ''}|${targetStamina ?? ''}|${oppKey}`
    : null;

  if (fullKey && memoCache.scoreCard?.has(fullKey)) {
    return memoCache.scoreCard.get(fullKey);
  }

  const breakdown = this.getCardPowerBreakdown(cardInstance, distance, uma, {
    scenarioId,
    goalMode,
    style,
  });
  const trainingScore = breakdown.powerScore;

  const synKey = memoCache
    ? `${master.id}|${distance}|${style}|${surface}|${goalMode}|${targetStamina ?? ''}|${oppKey}`
    : null;
  let synergyResult = synKey ? memoCache.synergy?.get(synKey) : null;
  if (!synergyResult) {
    synergyResult = scoreCardSkillSynergy(
      master,
      distance,
      style,
      surface,
      goalMode,
      { targetStamina, opponentContext }
    );
    if (synKey && memoCache.synergy) {
      memoCache.synergy.set(synKey, synergyResult);
    }
  }
  const { synergyScore, matchedHints, debuffHints, goldSummary } = synergyResult;

  const evKey = memoCache ? `${master.id}|${lbKey}|${distance}|${style}` : null;
  let eventEval = evKey ? memoCache.events?.get(evKey) : null;
  if (!eventEval) {
    eventEval = this.evaluateCardEventsAndEnergy(master, cardInstance.uncapLevel, {
      distance,
      style,
    });
    if (evKey && memoCache.events) {
      memoCache.events.set(evKey, eventEval);
    }
  }
  const blendCfg = metaWeights.cardScoreBlend || {};
  const eventWeight = blendCfg.eventWeight ?? 0.35;
  const eventAdj = Math.round((eventEval.eventEnergyScore - 45) * eventWeight);

  // Bônus modesto quando a Uma tem lacuna B/C/D e a carta entrega hints alinhados exatos
  const distRank = uma?.distanceAptitude?.[distance];
  const styleRank = uma?.styleAptitude?.[style];
  const hasUpgradeableGap =
    distRank === 'B' ||
    distRank === 'C' ||
    distRank === 'D' ||
    styleRank === 'B' ||
    styleRank === 'C' ||
    styleRank === 'D';
  const maxGapBonus = metaWeights.umaSuitability?.aptitudeHintMatchBonus ?? 8;
  const exactMatchedHints = matchedHints.filter((h) => !h.isPartialDistance);
  const aptitudeBonus =
    hasUpgradeableGap && exactMatchedHints.length > 0
      ? Math.min(Math.round(maxGapBonus), exactMatchedHints.length * 2)
      : 0;

  const skillsByRole = {};
  matchedHints.forEach((h) => {
    const r = h.role || 'Velocidade';
    skillsByRole[r] = (skillsByRole[r] || 0) + 1;
  });

  const goldExpected = goldSummary?.bestCompatibleGold?.expectedScore || 0;
  const totalScore = Math.round(
    trainingScore * (blendCfg.trainingWeight ?? 1.0) +
      synergyScore * (blendCfg.synergyWeight ?? 0.65) +
      eventAdj +
      aptitudeBonus
  );

  const result = {
    cardId: cardInstance.cardId,
    instance: cardInstance,
    master,
    trainingScore,
    cardStats: breakdown.stats,
    synergyScore,
    eventEnergyScore: eventEval.eventEnergyScore,
    goldTradeoff: eventEval.goldTradeoff,
    goldSummary,
    matchedHints,
    debuffHints,
    matchedHintDetails: matchedHints.map((h) => ({
      skillName: h.skillName,
      role: h.role,
      isGold: Boolean(h.isGold || h.isEventGold),
      isDebuff: Boolean(h.isDebuff || h.role === 'Tática / Debuff'),
      isPartialDistance: Boolean(h.isPartialDistance),
      groupId: h.groupId || null,
    })),
    aptitudeBonus,
    score: totalScore,
    buildScore: totalScore,
    explanation: {
      breakdown: {
        training: trainingScore,
        synergy: synergyScore,
        goldExpected,
        recovery: skillsByRole['Recuperação'] || 0,
        debuff: skillsByRole['Tática / Debuff'] || 0,
        events: eventAdj,
        aptitude: aptitudeBonus,
        skillsByRole,
      },
      topSwaps: [],
    },
  };

  if (fullKey && memoCache.scoreCard) {
    memoCache.scoreCard.set(fullKey, result);
  }
  return result;
}
