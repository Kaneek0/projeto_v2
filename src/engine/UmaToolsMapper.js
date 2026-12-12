import {
  getCharacterImageUrl,
  getSupportCardImageUrl,
  resolveUmaToolsAssetUrl,
} from './assetUrls.js';

const LB_LEVEL_INDEX = {
  SSR: { 0: 6, 1: 7, 2: 8, 3: 9, 4: 10 },
  SR: { 0: 5, 1: 6, 2: 7, 3: 8, 4: 9 },
  R: { 0: 4, 1: 5, 2: 6, 3: 7, 4: 8 },
};

const LEVEL_VALUES = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50];

const warnedUnknownEffectIds = new Set();
const unknownEffectCounts = new Map();

export function resetUnknownEffectTracker() {
  warnedUnknownEffectIds.clear();
  unknownEffectCounts.clear();
}

export function getUnknownEffectReport() {
  const report = {};
  for (const [id, count] of unknownEffectCounts.entries()) {
    report[String(id)] = count;
  }
  return report;
}

function safeParseArrayOrObject(val, fallback) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function applyEffectValue(target, effectId, value) {
  if (!value) return;
  switch (effectId) {
    case 1:
      target.friendshipBonus += value;
      break;
    case 2:
      target.moodEffect += value;
      break;
    case 3:
      target.statBonus.Speed = (target.statBonus.Speed || 0) + value;
      break;
    case 4:
      target.statBonus.Stamina = (target.statBonus.Stamina || 0) + value;
      break;
    case 5:
      target.statBonus.Power = (target.statBonus.Power || 0) + value;
      break;
    case 6:
      target.statBonus.Guts = (target.statBonus.Guts || 0) + value;
      break;
    case 7:
      target.statBonus.Wisdom = (target.statBonus.Wisdom || 0) + value;
      break;
    case 8:
      target.trainingBonus += value;
      break;
    case 14:
      target.initialStatGauge += value;
      break;
    case 15:
      target.raceBonus += value;
      break;
    case 16:
      target.fanBonus += value;
      break;
    case 17:
      target.hintLevelBonus += value;
      break;
    case 19:
      target.specialtyRate += value;
      break;
    case 25:
      target.eventRecovery = (target.eventRecovery || 0) + value;
      break;
    case 26:
      target.eventEffectiveness = (target.eventEffectiveness || 0) + value;
      break;
    case 27:
      target.failureProtection = (target.failureProtection || 0) + value;
      break;
    case 28:
      target.energyCostReduction = (target.energyCostReduction || 0) + value;
      break;
    case 30:
      target.skillPointBonus = (target.skillPointBonus || 0) + value;
      break;
    case 31:
      target.witFriendshipRecovery = (target.witFriendshipRecovery || 0) + value;
      break;
    default: {
      const key = String(effectId);
      unknownEffectCounts.set(key, (unknownEffectCounts.get(key) || 0) + 1);
      if (!warnedUnknownEffectIds.has(key)) {
        warnedUnknownEffectIds.add(key);
        console.warn(`[UmaToolsMapper] ID de efeito desconhecido: ${key}`);
      }
      break;
    }
  }
}

function normalizeStatBlock(raw) {
  if (!raw) return null;
  return {
    Speed: Number(raw.Speed) || 0,
    Stamina: Number(raw.Stamina) || 0,
    Power: Number(raw.Power) || 0,
    Guts: Number(raw.Guts) || 0,
    Wisdom: Number(raw.Wit ?? raw.Wisdom) || 0,
  };
}

function interpolateStats(low, high, ratio) {
  return {
    Speed: Math.round(low.Speed + (high.Speed - low.Speed) * ratio),
    Stamina: Math.round(low.Stamina + (high.Stamina - low.Stamina) * ratio),
    Power: Math.round(low.Power + (high.Power - low.Power) * ratio),
    Guts: Math.round(low.Guts + (high.Guts - low.Guts) * ratio),
    Wisdom: Math.round(low.Wisdom + (high.Wisdom - low.Wisdom) * ratio),
  };
}

function buildUmaBaseStatsByStar(rawStats, baseRarity) {
  if (!rawStats) return {};
  const byStar = {};
  for (let s = 1; s <= 5; s += 1) {
    const block = normalizeStatBlock(rawStats[`${s}★`]);
    if (block) byStar[String(s)] = block;
  }

  const baseBlock = byStar[String(baseRarity)];
  const fourStarBlock = byStar['4'];

  if (baseRarity === 1 && baseBlock && fourStarBlock) {
    if (!byStar['2']) byStar['2'] = interpolateStats(baseBlock, fourStarBlock, 0.25);
    if (!byStar['3']) byStar['3'] = interpolateStats(baseBlock, fourStarBlock, 0.5);
  } else if (baseRarity === 2 && baseBlock && fourStarBlock) {
    if (!byStar['3']) byStar['3'] = interpolateStats(baseBlock, fourStarBlock, 1 / 3);
  }

  return byStar;
}

export function buildCharacterSkillsLookup(externalChars) {
  const map = {};
  (externalChars || []).forEach((c) => {
    const cid = c.card_id ?? c.UmaId;
    if (!cid) return;

    const rawAwakening = safeParseArrayOrObject(c.awakening_skills, []);
    const rawInnate = safeParseArrayOrObject(c.innate_skills, []);
    const uniqueObj = safeParseArrayOrObject(c.unique_skill, null);

    const awakeningSkills = (Array.isArray(rawAwakening) ? rawAwakening : []).map(
      (skillName, idx) => {
        const potentialLevel = idx + 2;
        return {
          potentialLevel,
          skillName: String(skillName),
          isGold: potentialLevel === 3 || potentialLevel === 5,
        };
      }
    );

    map[String(cid)] = {
      awakeningSkills,
      innateSkills: Array.isArray(rawInnate) ? rawInnate.map(String) : [],
      uniqueSkillName: uniqueObj?.name_en ? String(uniqueObj.name_en) : '',
    };
  });
  return map;
}

export function mapUmaToolsCharacter(rawUma, charSkillsLookup = {}) {
  const apt = rawUma.UmaAptitudes || {};
  const surface = apt.Surface || {};
  const distance = apt.Distance || {};
  const strategy = apt.Strategy || {};
  const bonuses = rawUma.UmaStatBonuses || {};
  const baseRarity = Number(rawUma.UmaBaseStars) || 3;
  const rawId = String(rawUma.UmaId);
  const extraSkills = charSkillsLookup[rawId] || {};

  return {
    id: `uma_${rawId}`,
    rawId,
    name: rawUma.UmaName,
    title: rawUma.UmaNickname || '',
    image: getCharacterImageUrl(rawId),
    thumb: resolveUmaToolsAssetUrl(rawUma.UmaImage),
    server: rawUma.UmaServer || 'global',
    baseRarity,
    baseStatsByStar: buildUmaBaseStatsByStar(rawUma.UmaBaseStats, baseRarity),
    surfaceAptitude: {
      Turf: surface.Turf || 'G',
      Dirt: surface.Dirt || 'G',
    },
    distanceAptitude: {
      Sprint: distance.Short || 'G',
      Mile: distance.Mile || 'G',
      Medium: distance.Medium || 'G',
      Long: distance.Long || 'G',
    },
    styleAptitude: {
      FrontRunner: strategy.Front || 'G',
      PaceChaser: strategy.Pace || 'G',
      LateBloomer: strategy.Late || 'G',
      EndRunner: strategy.End || 'G',
    },
    statGains: {
      Speed: bonuses.Speed || 0,
      Stamina: bonuses.Stamina || 0,
      Power: bonuses.Power || 0,
      Guts: bonuses.Guts || 0,
      Wisdom: bonuses.Wit || 0,
    },
    uniqueSkillId: `skill_${rawId}`,
    uniqueSkillName: extraSkills.uniqueSkillName || '',
    innateSkills: extraSkills.innateSkills || [],
    awakeningSkills: extraSkills.awakeningSkills || [],
  };
}

export function mapUmaToolsSupportCard(rawCard, titleLookup = {}) {
  const rarity = rawCard.SupportRarity || 'SR';
  const lbIndices = LB_LEVEL_INDEX[rarity] || LB_LEVEL_INDEX.SR;
  const effectsByLB = {};

  for (let lb = 0; lb <= 4; lb += 1) {
    const idx = lbIndices[lb] ?? 6;
    const maxLevel = LEVEL_VALUES[idx] ?? 30;
    const entry = {
      friendshipBonus: 0,
      specialtyRate: 0,
      trainingBonus: 0,
      initialStatGauge: 0,
      hintLevelBonus: 0,
      moodEffect: 0,
      raceBonus: 0,
      fanBonus: 0,
      eventRecovery: 0,
      eventEffectiveness: 0,
      failureProtection: 0,
      energyCostReduction: 0,
      witFriendshipRecovery: 0,
      skillPointBonus: 0,
      statBonus: {},
    };

    (rawCard.SupportEffects || []).forEach((eff) => {
      const val = Array.isArray(eff.values) ? eff.values[idx] || 0 : 0;
      applyEffectValue(entry, eff.id, val);
    });

    if (rawCard.SupportUnique && maxLevel >= (rawCard.SupportUnique.level ?? 999)) {
      (rawCard.SupportUnique.effects || []).forEach((eff) => {
        // IDs >= 100 no UmaTools representam gatilhos condicionais (ex.: 101 bond, 104 fãs, 111/116 escaláveis)
        // cujo payload numérico não é exportado diretamente; preservados em uniqueEffect e avaliados no cardScoring.
        if (Number(eff.id) >= 100) return;
        applyEffectValue(entry, eff.id, eff.value || 0);
      });
    }

    effectsByLB[String(lb)] = entry;
  }

  const rawId = String(rawCard.SupportId);
  const metaTitle = titleLookup[rawId];
  const conditionalUniqueEffects = (rawCard.SupportUnique?.effects || [])
    .filter((eff) => Number(eff.id) >= 100)
    .map((eff) => ({ id: Number(eff.id), value: Number(eff.value) || 0 }));
  const uniqueEffect =
    conditionalUniqueEffects.length > 0
      ? {
          unlockLevel: Number(rawCard.SupportUnique?.level) || 30,
          conditionalEffects: conditionalUniqueEffects,
        }
      : undefined;

  return {
    id: `card_${rawId}`,
    rawId,
    name: rawCard.SupportName,
    title: metaTitle || '',
    image: getSupportCardImageUrl(rawId),
    thumb: resolveUmaToolsAssetUrl(rawCard.SupportImage),
    cardType: rawCard.SupportType === 'Wit' ? 'Wisdom' : rawCard.SupportType,
    rarity,
    server: rawCard.SupportServer || 'global',
    providedSkillIds: (rawCard.SupportHints || [])
      .filter((h) => h.SkillId)
      .map((h) => String(h.SkillId)),
    hints: (rawCard.SupportHints || [])
      .filter((h) => h.Name)
      .map((h) => h.Name),
    effectsByLB,
    ...(uniqueEffect ? { uniqueEffect } : {}),
  };
}

export function buildSupportTitleLookup(externalCards) {
  const map = {};
  (externalCards || []).forEach((c) => {
    const sid = c.support_id ?? c.SupportId;
    const title = c.title_en ?? c.title;
    if (sid && title) {
      map[String(sid)] = String(title);
    }
  });
  return map;
}

export function mapUmaToolsDataset(
  rawUmas,
  rawCards,
  { serverFilter = 'global', titleLookup = {}, charSkillsLookup = {} } = {}
) {
  const umas = (rawUmas || [])
    .filter((u) => !serverFilter || u.UmaServer === serverFilter)
    .map((u) => mapUmaToolsCharacter(u, charSkillsLookup));

  const supportCards = (rawCards || [])
    .filter((c) => !serverFilter || c.SupportServer === serverFilter)
    .map((c) => mapUmaToolsSupportCard(c, titleLookup));

  return { umas, supportCards };
}
