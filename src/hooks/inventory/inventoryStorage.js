import {
  computeParentLineageSummary,
  normalizeWhiteSparksList,
} from '../../engine/UmaMoeParentHelper';
import { getSupportCardLevel } from '../../components/gameVisualHelpers';

export const DEFAULT_OWNED_UMAS = [
  { umaId: 'uma_100201', starUnlock: 4, potentialLevel: 5 },
  { umaId: 'uma_100601', starUnlock: 3, potentialLevel: 5 },
];

export const DEFAULT_OWNED_CARDS = [
  { cardId: 'card_30028', uncapLevel: 4, cardLevel: 50 },
  { cardId: 'card_30010', uncapLevel: 1, cardLevel: 35 },
  { cardId: 'card_20013', uncapLevel: 4, cardLevel: 45 },
];

export const LEGACY_ID_MAP = {
  uma_100101: 'uma_100201',
  card_20045: 'card_30028',
  card_20012: 'card_30010',
  card_10008: 'card_20013',
};

const VALID_BLUE_STATS = new Set(['Speed', 'Stamina', 'Power', 'Guts', 'Wisdom']);
const VALID_PINK_APTITUDES = new Set([
  'Turf',
  'Dirt',
  'Sprint',
  'Mile',
  'Medium',
  'Long',
  'FrontRunner',
  'PaceChaser',
  'LateBloomer',
  'EndRunner',
]);

export function getMinStars(repo, umaId) {
  return repo.getUma(umaId)?.baseRarity || 1;
}

export function loadSavedUmas(repo) {
  try {
    const raw = localStorage.getItem('umaoptima_owned_umas');
    const parsed = raw ? JSON.parse(raw) : DEFAULT_OWNED_UMAS;
    if (!Array.isArray(parsed)) return DEFAULT_OWNED_UMAS;
    const deduped = new Map();
    parsed.forEach((item) => {
      if (!item?.umaId) return;
      const mappedId = LEGACY_ID_MAP[item.umaId] || item.umaId;
      const minStars = getMinStars(repo, mappedId);
      const starUnlock = Math.max(Number(item.starUnlock) || minStars, minStars);
      const potentialLevel = Math.max(1, Math.min(5, Number(item.potentialLevel) || 1));
      const existing = deduped.get(mappedId);
      if (!existing) {
        deduped.set(mappedId, {
          ...item,
          umaId: mappedId,
          starUnlock,
          potentialLevel,
        });
      } else {
        deduped.set(mappedId, {
          ...existing,
          ...item,
          umaId: mappedId,
          starUnlock: Math.max(existing.starUnlock, starUnlock),
          potentialLevel: Math.max(existing.potentialLevel || 1, potentialLevel),
        });
      }
    });
    return Array.from(deduped.values());
  } catch {
    return DEFAULT_OWNED_UMAS;
  }
}

export function loadSavedCards(repo) {
  try {
    const raw = localStorage.getItem('umaoptima_owned_cards');
    const parsed = raw ? JSON.parse(raw) : DEFAULT_OWNED_CARDS;
    if (!Array.isArray(parsed)) return DEFAULT_OWNED_CARDS;
    const deduped = new Map();
    parsed.forEach((item) => {
      if (!item?.cardId) return;
      const cardId = LEGACY_ID_MAP[item.cardId] || item.cardId;
      const uncapLevel = Math.max(0, Math.min(4, Number(item.uncapLevel) || 0));
      const masterCard = repo?.getSupportCard?.(cardId);
      // Antes de repo.init() terminar, masterCard ainda está vazio: usar teto SSR evita rebaixar SSR MLB Lv50 para Lv45.
      const rarity = masterCard?.rarity || 'SSR';
      const { level } = getSupportCardLevel(rarity, uncapLevel, item.cardLevel);
      const existing = deduped.get(cardId);
      if (!existing) {
        deduped.set(cardId, {
          ...item,
          cardId,
          uncapLevel,
          cardLevel: level,
        });
      } else {
        const mergedUncap = Math.max(existing.uncapLevel, uncapLevel);
        const mergedLvRaw = Math.max(existing.cardLevel || 1, level);
        const { level: clampedMergedLv } = getSupportCardLevel(rarity, mergedUncap, mergedLvRaw);
        deduped.set(cardId, {
          ...existing,
          ...item,
          cardId,
          uncapLevel: mergedUncap,
          cardLevel: clampedMergedLv,
        });
      }
    });
    return Array.from(deduped.values());
  } catch {
    return DEFAULT_OWNED_CARDS;
  }
}

export function sanitizeGrandparentSlot(repo, slot) {
  if (!slot || typeof slot !== 'object' || !slot.umaId || typeof slot.umaId !== 'string') {
    return null;
  }
  const mappedUmaId = LEGACY_ID_MAP[slot.umaId] || slot.umaId;
  const hasMasterUmas = (repo?.umas?.size || 0) > 0;
  if (hasMasterUmas && !repo.getUma(mappedUmaId)) return null;
  const blueStat = VALID_BLUE_STATS.has(slot.blueStat) ? slot.blueStat : 'Power';
  const blueStars = Math.max(1, Math.min(3, Math.round(Number(slot.blueStars) || 3)));
  const pinkAptitude = VALID_PINK_APTITUDES.has(slot.pinkAptitude) ? slot.pinkAptitude : 'Mile';
  const pinkStars = Math.max(1, Math.min(3, Math.round(Number(slot.pinkStars) || 2)));
  const uniqueStars = Math.max(1, Math.min(3, Math.round(Number(slot.uniqueStars) || 2)));
  const whiteSparks = normalizeWhiteSparksList(slot.whiteSparks, 24, 3);
  return {
    umaId: mappedUmaId,
    blueStat,
    blueStars,
    pinkAptitude,
    pinkStars,
    uniqueStars,
    whiteSparks,
  };
}

export function sanitizeParentItem(repo, item, index = 0) {
  if (!item || typeof item !== 'object') return null;
  const rawUmaId = item.umaId || item.id;
  if (!rawUmaId || typeof rawUmaId !== 'string') return null;
  const mappedUmaId = LEGACY_ID_MAP[rawUmaId] || rawUmaId;
  const hasMasterUmas = (repo?.umas?.size || 0) > 0;
  if (hasMasterUmas && !repo.getUma(mappedUmaId)) return null;

  const rawLegacy = Array.isArray(item.legacyOrigin) ? item.legacyOrigin : [];
  const gp1 = sanitizeGrandparentSlot(repo, rawLegacy[0]);
  const gp2 = sanitizeGrandparentSlot(repo, rawLegacy[1]);
  const legacyOrigin = [gp1, gp2];
  const hasGrandparents = Boolean(gp1 || gp2);

  const rawOwnBlueStat = item.ownBlueStat || item.blueStat;
  const ownBlueStat = VALID_BLUE_STATS.has(rawOwnBlueStat) ? rawOwnBlueStat : 'Power';
  const rawOwnBlueStars = Number(item.ownBlueStars ?? item.blueStars ?? (hasGrandparents ? 3 : 9));
  const ownBlueStars = hasGrandparents
    ? Math.max(1, Math.min(3, Math.round(rawOwnBlueStars) || 3))
    : Math.max(1, Math.min(9, Math.round(rawOwnBlueStars) || 9));

  const rawOwnPinkAptitude = item.ownPinkAptitude || item.pinkAptitude;
  const ownPinkAptitude = VALID_PINK_APTITUDES.has(rawOwnPinkAptitude)
    ? rawOwnPinkAptitude
    : 'Mile';
  const rawOwnPinkStars = Number(item.ownPinkStars ?? item.pinkStars ?? 3);
  const ownPinkStars = hasGrandparents
    ? Math.max(1, Math.min(3, Math.round(rawOwnPinkStars) || 3))
    : Math.max(1, Math.min(9, Math.round(rawOwnPinkStars) || 3));

  const uniqueStars = Math.max(1, Math.min(3, Math.round(Number(item.uniqueStars) || 3)));
  const source = item.source === 'friend' ? 'friend' : 'owned';

  const hasGpWhite = Boolean(gp1?.whiteSparks?.length || gp2?.whiteSparks?.length);
  const ownWhiteSparks = Array.isArray(item.ownWhiteSparks)
    ? normalizeWhiteSparksList(item.ownWhiteSparks, 24, 3)
    : !hasGpWhite
      ? normalizeWhiteSparksList(item.whiteSparks, 24, 3)
      : [];

  const note = typeof item.note === 'string' ? item.note.trim().slice(0, 80) : '';
  const id =
    typeof item.id === 'string' && item.id.startsWith('par_')
      ? item.id
      : `par_${mappedUmaId}_${index}_${Date.now().toString(36)}`;

  const draftWithLineage = {
    id,
    umaId: mappedUmaId,
    source,
    ownBlueStat,
    ownBlueStars,
    ownPinkAptitude,
    ownPinkStars,
    uniqueStars,
    legacyOrigin,
    ownWhiteSparks,
    whiteSparks: Array.isArray(item.whiteSparks) ? item.whiteSparks : [],
    note,
  };
  const lineage = computeParentLineageSummary(draftWithLineage);

  return {
    ...draftWithLineage,
    ownWhiteSparks: lineage.ownWhiteSparks,
    whiteSparks: lineage.combinedWhiteSparks,
    whiteBreakdown: lineage.whiteBreakdown,
    blueStat: lineage.primaryBlueStat,
    blueStars: lineage.totalBlueStars,
    blueBreakdown: lineage.blueBreakdown,
    pinkAptitude: lineage.primaryPinkAptitude,
    pinkStars: lineage.totalPinkStars,
    pinkBreakdown: lineage.pinkBreakdown,
  };
}

export function loadSavedParents(repo) {
  try {
    const raw = localStorage.getItem('umaoptima_owned_parents');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seenIds = new Set();
    return parsed
      .map((item, idx) => sanitizeParentItem(repo, item, idx))
      .filter((item) => {
        if (!item || seenIds.has(item.id)) return false;
        seenIds.add(item.id);
        return true;
      });
  } catch {
    return [];
  }
}

export function createInitialInventoryState(repo) {
  return {
    ownedUmas: loadSavedUmas(repo),
    ownedCards: loadSavedCards(repo),
    ownedParents: loadSavedParents(repo),
    selectedDeleteUmaIds: [],
    selectedDeleteCardIds: [],
    selectedDeleteParentIds: [],
    deletedBackup: null,
    filters: {
      umaSearch: '',
      umaStar: 'ALL',
      cardSearch: '',
      cardRarity: 'ALL',
      cardType: 'ALL',
      parentSearch: '',
      parentBlue: 'ALL',
      parentSource: 'ALL',
    },
    trays: {
      umasOpen: true,
      cardsOpen: true,
      parentsOpen: true,
      umasCompact: false,
      cardsCompact: false,
      parentsCompact: false,
    },
    addModal: {
      isOpen: false,
      type: 'uma',
      selectedIds: [],
      focusedId: '',
      batchConfigs: {},
      search: '',
      umaStarFilter: 'ALL',
      cardRarityFilter: 'ALL',
      cardTypeFilter: 'ALL',
      error: '',
      star: 3,
      potential: 3,
      uncap: 4,
    },
    editingUma: null,
    editingCard: null,
    parentModalState: null,
    bulkEdit: {
      isOpen: false,
      scope: 'all',
      drafts: {},
      search: '',
      applyLb: 'keep',
      applyLevelMode: 'keep',
      applyCustomLevel: 50,
    },
    bulkEditUmas: {
      isOpen: false,
      scope: 'all',
      drafts: {},
      search: '',
      applyStar: 'keep',
      applyPotential: 'keep',
    },
    transfer: {
      isOpen: false,
      tab: 'export',
      importText: '',
      importMode: 'merge',
      importFileName: '',
      exportCopied: false,
      exportTimestamp: '',
    },
    clearModal: {
      isOpen: false,
      scope: 'all',
    },
  };
}

function resolveValue(current, updater) {
  return typeof updater === 'function' ? updater(current) : updater;
}

export function inventoryReducer(state, action) {
  switch (action.type) {
    case 'PATCH':
      return { ...state, ...action.payload };
    case 'SET_FIELD':
      return {
        ...state,
        [action.field]: resolveValue(state[action.field], action.value),
      };
    case 'SET_SUB_FIELD':
      return {
        ...state,
        [action.group]: {
          ...state[action.group],
          [action.field]: resolveValue(state[action.group][action.field], action.value),
        },
      };
    case 'PATCH_GROUP':
      return {
        ...state,
        [action.group]: {
          ...state[action.group],
          ...action.payload,
        },
      };
    default:
      return state;
  }
}
