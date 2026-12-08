import umamoeAffinity from '../data/umamoe_affinity.json';

const UMA_MOE_CHAR_INDEX = new Map();
(umamoeAffinity.chars || []).forEach((charId, idx) => {
  UMA_MOE_CHAR_INDEX.set(Number(charId), idx);
});
const UMA_MOE_CHAR_COUNT = (umamoeAffinity.chars || []).length;

export const UMA_MOE_BLUE_FACTORS = {
  Speed: { factorId: 10, label: 'Speed' },
  Stamina: { factorId: 20, label: 'Stamina' },
  Power: { factorId: 30, label: 'Power' },
  Guts: { factorId: 40, label: 'Guts' },
  Wit: { factorId: 50, label: 'Wit' },
  Wisdom: { factorId: 50, label: 'Wit' },
};

export const UMA_MOE_PINK_FACTORS = {
  Turf: { factorId: 110, label: 'Turf', category: 'Pista' },
  Dirt: { factorId: 120, label: 'Dirt', category: 'Pista' },
  FrontRunner: { factorId: 210, label: 'Front Runner', category: 'Posição' },
  PaceChaser: { factorId: 220, label: 'Pace Chaser', category: 'Posição' },
  LateBloomer: { factorId: 230, label: 'Late Surger', category: 'Posição' },
  EndRunner: { factorId: 240, label: 'End Closer', category: 'Posição' },
  Sprint: { factorId: 310, label: 'Sprint', category: 'Distância' },
  Mile: { factorId: 320, label: 'Mile', category: 'Distância' },
  Medium: { factorId: 330, label: 'Medium', category: 'Distância' },
  Long: { factorId: 340, label: 'Long', category: 'Distância' },
};

export const UMA_MOE_SCENARIO_FACTORS = {
  scenario_ura: { factorId: 300010, label: 'URA Finale' },
  scenario_aoharu: { factorId: 300020, label: 'Unity Cup' },
  scenario_climax: { factorId: 300030, label: 'TS Climax Scenario' },
  scenario_grand_live: { factorId: 300040, label: 'Our Grand Concert' },
  scenario_grandmasters: { factorId: 300050, label: 'Grandmasters' },
};

export const UMA_MOE_WHITE_SKILL_FACTORS = {
  Groundwork: 201600,
  'Early Lead': 200530,
  'Tail Held High': 201610,
  'Front Runner Corners ○': 201250,
  'Dodging Danger': 201260,
  'Prepared to Pass': 200580,
  'Head-On': 201900,
  Slipstream: 201650,
  'Pace Chaser Corners ○': 201320,
  'Slick Surge': 200600,
  'Ramp Up': 200460,
  'Late Surger Corners ○': 201390,
  Updrafters: 200700,
  'Straightaway Spurt': 200640,
  'Uma Stan': 201590,
  'End Closer Corners ○': 201460,
  'Corner Recovery ○': 200350,
  'Down in the Dirt ○': 202300,
};

export function getUmaMoeCharacterId(umaOrId) {
  if (!umaOrId) return null;
  if (typeof umaOrId === 'object') {
    const raw = Number(umaOrId.rawId);
    if (Number.isFinite(raw) && raw >= 1000) return raw;
    if (typeof umaOrId.id === 'string') {
      const parsed = Number(umaOrId.id.replace(/^uma_/, ''));
      if (Number.isFinite(parsed) && parsed >= 1000) return parsed;
    }
    return null;
  }
  const parsed = Number(String(umaOrId).replace(/^uma_/, ''));
  return Number.isFinite(parsed) && parsed >= 1000 ? parsed : null;
}

export function getUmaMoeBaseId(umaOrId) {
  const charId = getUmaMoeCharacterId(umaOrId);
  if (!charId) return null;
  return charId >= 10000 ? Math.floor(charId / 100) : charId;
}

export function getUmaMoeUniqueFactorId(umaOrId) {
  const charId = getUmaMoeCharacterId(umaOrId);
  if (!charId || charId < 10000) return null;
  return charId * 10;
}

export function getUmaMoeSupportCardId(cardOrId) {
  if (!cardOrId) return null;
  if (typeof cardOrId === 'object') {
    const raw = Number(cardOrId.rawId);
    if (Number.isFinite(raw) && raw > 0) return raw;
    if (typeof cardOrId.id === 'string') {
      const parsed = Number(cardOrId.id.replace(/^card_/, ''));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return null;
  }
  const parsed = Number(String(cardOrId).replace(/^card_/, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function getUmaMoePairAffinity(umaA, umaB) {
  const baseA = getUmaMoeBaseId(umaA);
  const baseB = getUmaMoeBaseId(umaB);
  if (!baseA || !baseB || baseA === baseB) return 0;
  const idxA = UMA_MOE_CHAR_INDEX.get(baseA);
  const idxB = UMA_MOE_CHAR_INDEX.get(baseB);
  if (idxA === undefined || idxB === undefined || !UMA_MOE_CHAR_COUNT) return 0;
  return Number(umamoeAffinity.aff2[idxA * UMA_MOE_CHAR_COUNT + idxB]) || 0;
}

export function getAffinityTierInfo(basePairSum) {
  if (basePairSum >= 72) {
    return {
      symbol: '◎',
      label: 'Afinidade Base Alta',
      tone: 'emerald',
    };
  }
  if (basePairSum >= 50) {
    return {
      symbol: '○',
      label: 'Boa Base (◎ c/ G1)',
      tone: 'sky',
    };
  }
  return {
    symbol: '△',
    label: 'Base Moderada (Use avós/G1)',
    tone: 'amber',
  };
}

export function scoreUmaMoeParentPair(targetUma, parent1Uma, parent2Uma) {
  const targetToP1 = getUmaMoePairAffinity(targetUma, parent1Uma);
  const targetToP2 = getUmaMoePairAffinity(targetUma, parent2Uma);
  const p1ToP2 = parent1Uma && parent2Uma ? getUmaMoePairAffinity(parent1Uma, parent2Uma) : 0;
  const baseSum = targetToP1 + targetToP2 + p1ToP2;
  return {
    targetToP1,
    targetToP2,
    p1ToP2,
    baseSum,
    tier: getAffinityTierInfo(baseSum),
  };
}

export function encodeUmaMoeCompactFilters(compactObj) {
  if (!compactObj || Object.keys(compactObj).length === 0) return '';
  const json = JSON.stringify(compactObj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}

export function buildUmaMoeDatabaseUrl({
  targetUmaId = null,
  mainParentId = null,
  includeMainParentIds = [],
  blueSparks = [],
  pinkSparks = [],
  optionalWhiteFactorIds = [],
  supportCardId = null,
} = {}) {
  const compact = {};

  if (targetUmaId || mainParentId) {
    compact.t = [targetUmaId || null, mainParentId || null, null, null];
  }

  if (!mainParentId && Array.isArray(includeMainParentIds) && includeMainParentIds.length > 0) {
    compact.imp = includeMainParentIds.filter((id) => Number.isFinite(Number(id))).map(Number);
  }

  if (Array.isArray(blueSparks) && blueSparks.length > 0) {
    compact.b = blueSparks.map(([factorId, minStars = 3, maxStars = 9]) => [
      Number(factorId),
      Math.max(1, Math.min(9, Number(minStars) || 1)),
      Math.max(1, Math.min(9, Number(maxStars) || 9)),
    ]);
  }

  if (Array.isArray(pinkSparks) && pinkSparks.length > 0) {
    compact.p = pinkSparks.map(([factorId, minStars = 1, maxStars = 9]) => [
      Number(factorId),
      Math.max(1, Math.min(9, Number(minStars) || 1)),
      Math.max(1, Math.min(9, Number(maxStars) || 9)),
    ]);
  }

  if (Array.isArray(optionalWhiteFactorIds) && optionalWhiteFactorIds.length > 0) {
    compact.ow = optionalWhiteFactorIds
      .filter((id) => Number.isFinite(Number(id)) && Number(id) > 0)
      .map((id) => Number(id));
  }

  if (supportCardId) {
    compact.sc = String(supportCardId);
  }

  const encoded = encodeUmaMoeCompactFilters(compact);
  if (!encoded) return 'https://uma.moe/database';
  return `https://uma.moe/database?filters=${encodeURIComponent(encoded)}`;
}

export function buildUmaMoeTrainerUrl(trainerId) {
  const clean = String(trainerId || '').trim();
  if (!clean) return 'https://uma.moe/database';
  return `https://uma.moe/database?trainer_id=${encodeURIComponent(clean)}`;
}

export function buildUmaMoeCharacterUrl(umaOrId) {
  const charId = getUmaMoeCharacterId(umaOrId);
  if (!charId) return 'https://uma.moe/database';
  return `https://uma.moe/umamusume/characters/${charId}`;
}

export const UMA_MOE_LINEAGE_PLANNER_URL = 'https://uma.moe/tools/lineage-planner';

export const WHITE_SPARK_G1_RACES = [
  'Arima Kinen',
  'Asahi Hai Futurity Stakes',
  'Champions Cup',
  'February Stakes',
  'Hanshin Juvenile Fillies',
  'Hopeful Stakes',
  'Japan Cup',
  'JBC Classic',
  "JBC Ladies' Classic",
  'JBC Sprint',
  'Kashiwa Kinen',
  'Kikuka Sho',
  'Mile Championship',
  'Mile Championship Nambu Hai',
  'NHK Mile Cup',
  'Oka Sho',
  'Osaka Hai',
  'Queen Elizabeth II Cup',
  'Satsuki Sho',
  'Shuka Sho',
  'Sprinters Stakes',
  'Takamatsunomiya Kinen',
  'Takarazuka Kinen',
  'Teio Sho',
  'Tenno Sho (Autumn)',
  'Tenno Sho (Spring)',
  'Tokyo Daishoten',
  'Tokyo Yushun (Japanese Derby)',
  'Victoria Mile',
  'Yasuda Kinen',
  'Yushun Himba (Japanese Oaks)',
];

export function getWhiteSparkName(entry) {
  if (!entry) return '';
  if (typeof entry === 'string') return entry.trim();
  return String(entry.name || entry.skillName || '').trim();
}

export function getWhiteSparkStars(entry) {
  if (entry && typeof entry === 'object' && entry.stars !== undefined) {
    const n = Math.round(Number(entry.stars));
    return Number.isFinite(n) ? Math.max(1, Math.min(9, n)) : 2;
  }
  return 2;
}

export function isValidWhiteSparkName(rawName) {
  const name = String(rawName || '').trim();
  if (name.length < 3) return false;
  // Require at least two alphanumeric characters so stray fragments/punctuation are rejected
  const alnumCount = (name.match(/[a-z0-9]/gi) || []).length;
  return alnumCount >= 3;
}

export function normalizeWhiteSparkEntry(entry, maxStars = 3) {
  const name = getWhiteSparkName(entry);
  if (!isValidWhiteSparkName(name)) return null;
  const rawStars = getWhiteSparkStars(entry);
  return {
    name,
    stars: Math.max(1, Math.min(maxStars, rawStars)),
  };
}

export function normalizeWhiteSparksList(list, maxItems = 36, maxStars = 3) {
  const map = new Map();
  (Array.isArray(list) ? list : []).forEach((item) => {
    const norm = normalizeWhiteSparkEntry(item, maxStars);
    if (!norm) return;
    const key = norm.name.toLowerCase();
    const prev = map.get(key);
    if (!prev || norm.stars > prev.stars) {
      map.set(key, norm);
    }
  });
  return Array.from(map.values()).slice(0, maxItems);
}

export function buildAllWhiteSparkCatalog(
  allUmas = [],
  allCards = [],
  extraWhiteSkills = [],
  goldSkillSet = null
) {
  const isGoldName = (name) => Boolean(goldSkillSet && goldSkillSet.has(name));
  const collectedGold = new Set();
  const uniqueSkillNames = new Set();

  (allUmas || []).forEach((u) => {
    if (u?.uniqueSkillName) uniqueSkillNames.add(String(u.uniqueSkillName).trim());
    (u?.awakeningSkills || []).forEach((sk) => {
      if (sk?.isGold && sk?.skillName) collectedGold.add(String(sk.skillName).trim());
    });
  });

  (allCards || []).forEach((c) => {
    (c?.events || []).forEach((ev) => {
      if (ev?.isGold && ev?.skillName) collectedGold.add(String(ev.skillName).trim());
    });
  });

  const entryMap = new Map();
  const addEntry = (rawName, category, extra = {}) => {
    const name = String(rawName || '').trim();
    if (!name) return;
    if (/^initial\s+/i.test(name) || /\bbonus$/i.test(name)) return;
    if (category === 'skill' && (isGoldName(name) || collectedGold.has(name) || uniqueSkillNames.has(name))) {
      return;
    }
    const key = name.toLowerCase();
    const existing = entryMap.get(key);
    if (!existing) {
      entryMap.set(key, {
        name,
        category,
        factorId: UMA_MOE_WHITE_SKILL_FACTORS[name] || extra.factorId || null,
        role: extra.role || null,
      });
    } else {
      entryMap.set(key, {
        ...existing,
        factorId: existing.factorId || UMA_MOE_WHITE_SKILL_FACTORS[name] || extra.factorId || null,
        role: existing.role || extra.role || null,
      });
    }
  };

  Object.entries(UMA_MOE_WHITE_SKILL_FACTORS).forEach(([name, factorId]) => {
    addEntry(name, 'skill', { factorId });
  });

  (extraWhiteSkills || []).forEach((item) => {
    if (typeof item === 'string') {
      addEntry(item, 'skill');
    } else if (item?.name) {
      addEntry(item.name, 'skill', { role: item.role || null });
    }
  });

  (allCards || []).forEach((c) => {
    (c?.hints || []).forEach((h) => addEntry(h, 'skill'));
    (c?.events || []).forEach((ev) => {
      if (ev?.skillName && !ev.isGold) addEntry(ev.skillName, 'skill');
    });
  });

  (allUmas || []).forEach((u) => {
    (u?.innateSkills || []).forEach((sk) => {
      const n = typeof sk === 'string' ? sk : sk?.skillName;
      if (n) addEntry(n, 'skill');
    });
    (u?.awakeningSkills || []).forEach((sk) => {
      if (sk?.skillName && !sk.isGold) addEntry(sk.skillName, 'skill');
    });
  });

  Object.values(UMA_MOE_SCENARIO_FACTORS).forEach((sc) => {
    addEntry(sc.label, 'scenario', { factorId: sc.factorId });
  });

  WHITE_SPARK_G1_RACES.forEach((raceName) => {
    addEntry(raceName, 'race');
  });

  return Array.from(entryMap.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function computeParentLineageSummary(parentItem) {
  if (!parentItem) {
    return {
      hasGrandparents: false,
      activeGrandparents: [],
      ownBlueStat: 'Power',
      ownBlueStars: 3,
      ownPinkAptitude: 'Mile',
      ownPinkStars: 3,
      blueBreakdown: { Power: 3 },
      pinkBreakdown: { Mile: 3 },
      totalBlueStars: 3,
      totalPinkStars: 3,
      primaryBlueStat: 'Power',
      primaryPinkAptitude: 'Mile',
      blueSummaryLabel: '3★ Power',
      pinkSummaryLabel: '3★ Mile',
      ownWhiteSparks: [],
      gpWhiteSparks: [[], []],
      whiteBreakdown: [],
      combinedWhiteSparks: [],
    };
  }

  const legacyList = Array.isArray(parentItem.legacyOrigin) ? parentItem.legacyOrigin : [];
  const activeGrandparents = legacyList.filter((g) => g && g.umaId);
  const hasGrandparents = activeGrandparents.length > 0;

  const ownBlueStat = parentItem.ownBlueStat || parentItem.blueStat || 'Power';
  const rawOwnBlue = Number(parentItem.ownBlueStars ?? parentItem.blueStars ?? (hasGrandparents ? 3 : 9));
  const ownBlueStars = hasGrandparents
    ? Math.max(1, Math.min(3, Math.round(rawOwnBlue) || 3))
    : Math.max(1, Math.min(9, Math.round(rawOwnBlue) || 9));

  const ownPinkAptitude = parentItem.ownPinkAptitude || parentItem.pinkAptitude || 'Mile';
  const rawOwnPink = Number(parentItem.ownPinkStars ?? parentItem.pinkStars ?? 3);
  const ownPinkStars = hasGrandparents
    ? Math.max(1, Math.min(3, Math.round(rawOwnPink) || 3))
    : Math.max(1, Math.min(9, Math.round(rawOwnPink) || 3));

  const blueBreakdown = { [ownBlueStat]: ownBlueStars };
  const pinkBreakdown = { [ownPinkAptitude]: ownPinkStars };

  activeGrandparents.forEach((gp) => {
    const gBlue = gp.blueStat || 'Power';
    const gBlueStars = Math.max(1, Math.min(3, Math.round(Number(gp.blueStars) || 3)));
    blueBreakdown[gBlue] = (blueBreakdown[gBlue] || 0) + gBlueStars;

    const gPink = gp.pinkAptitude || 'Mile';
    const gPinkStars = Math.max(1, Math.min(3, Math.round(Number(gp.pinkStars) || 3)));
    pinkBreakdown[gPink] = (pinkBreakdown[gPink] || 0) + gPinkStars;
  });

  const totalBlueStars = Object.values(blueBreakdown).reduce((a, b) => a + b, 0);
  const totalPinkStars = Object.values(pinkBreakdown).reduce((a, b) => a + b, 0);

  const sortedBlue = Object.entries(blueBreakdown).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    if (a[0] === ownBlueStat) return -1;
    if (b[0] === ownBlueStat) return 1;
    return 0;
  });
  const sortedPink = Object.entries(pinkBreakdown).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    if (a[0] === ownPinkAptitude) return -1;
    if (b[0] === ownPinkAptitude) return 1;
    return 0;
  });

  const gp0White = legacyList[0]?.umaId ? normalizeWhiteSparksList(legacyList[0].whiteSparks, 24) : [];
  const gp1White = legacyList[1]?.umaId ? normalizeWhiteSparksList(legacyList[1].whiteSparks, 24) : [];
  const hasExplicitOwnWhite = Array.isArray(parentItem.ownWhiteSparks);
  const ownWhiteSparks = hasExplicitOwnWhite
    ? normalizeWhiteSparksList(parentItem.ownWhiteSparks, 24)
    : gp0White.length === 0 && gp1White.length === 0
      ? normalizeWhiteSparksList(parentItem.whiteSparks, 36)
      : [];

  const whiteMap = new Map();
  const addWhitePart = (list, slotKey) => {
    list.forEach((ws) => {
      const key = ws.name.toLowerCase();
      const prev = whiteMap.get(key) || {
        name: ws.name,
        ownStars: 0,
        gp1Stars: 0,
        gp2Stars: 0,
        totalStars: 0,
        maxStars: 0,
        sources: [],
      };
      if (slotKey === 'own') prev.ownStars = ws.stars;
      if (slotKey === 'gp1') prev.gp1Stars = ws.stars;
      if (slotKey === 'gp2') prev.gp2Stars = ws.stars;
      prev.totalStars = prev.ownStars + prev.gp1Stars + prev.gp2Stars;
      prev.maxStars = Math.max(prev.ownStars, prev.gp1Stars, prev.gp2Stars);
      if (!prev.sources.includes(slotKey)) prev.sources.push(slotKey);
      whiteMap.set(key, prev);
    });
  };
  addWhitePart(ownWhiteSparks, 'own');
  addWhitePart(gp0White, 'gp1');
  addWhitePart(gp1White, 'gp2');

  const whiteBreakdown = Array.from(whiteMap.values()).sort((a, b) => {
    if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
    return a.name.localeCompare(b.name);
  });

  const combinedWhiteSparks = whiteBreakdown.map((wb) => ({
    name: wb.name,
    stars: wb.totalStars,
    maxStars: wb.maxStars,
    ownStars: wb.ownStars,
    gp1Stars: wb.gp1Stars,
    gp2Stars: wb.gp2Stars,
  }));

  return {
    hasGrandparents,
    activeGrandparents,
    ownBlueStat,
    ownBlueStars,
    ownPinkAptitude,
    ownPinkStars,
    blueBreakdown,
    pinkBreakdown,
    totalBlueStars,
    totalPinkStars,
    primaryBlueStat: sortedBlue[0]?.[0] || ownBlueStat,
    primaryPinkAptitude: sortedPink[0]?.[0] || ownPinkAptitude,
    blueSummaryLabel: sortedBlue
      .map(([k, v]) => `${v}★ ${k === 'Wisdom' ? 'Wit' : k}`)
      .join(' + '),
    pinkSummaryLabel: sortedPink.map(([k, v]) => `${v}★ ${k}`).join(' + '),
    ownWhiteSparks,
    gpWhiteSparks: [gp0White, gp1White],
    whiteBreakdown,
    combinedWhiteSparks,
  };
}

export function getParentLineageAffinity(targetUma, parentUma, legacyOrigin = []) {
  const targetToParent = getUmaMoePairAffinity(targetUma, parentUma);
  const activeGps = (Array.isArray(legacyOrigin) ? legacyOrigin : []).filter((g) => g && g.umaId);
  let gpScore = 0;
  const gpBreakdown = activeGps.map((gp) => {
    const tToGp = getUmaMoePairAffinity(targetUma, gp.umaId);
    const pToGp = getUmaMoePairAffinity(parentUma, gp.umaId);
    gpScore += tToGp + pToGp;
    return { umaId: gp.umaId, targetToGp: tToGp, parentToGp: pToGp };
  });
  return {
    targetToParent,
    grandparentBonus: gpScore,
    totalSingleSideAffinity: targetToParent + gpScore,
    gpBreakdown,
  };
}
