import { CURRENT_SCHEMA_VERSION } from './migrations.js';

export const LEGACY_ID_MAP = {
  uma_100101: 'uma_100201',
  card_20045: 'card_30028',
  card_20012: 'card_30010',
  card_10008: 'card_20013',
};

const VALID_ARENA_STYLES = new Set([
  'FrontRunner',
  'PaceChaser',
  'LateBloomer',
  'EndRunner',
]);

function computeSupportLevel(rarity, uncapLevel, customLevel = null) {
  const lb = Math.max(0, Math.min(4, Number(uncapLevel) || 0));
  const maxByRarity = {
    SSR: [30, 35, 40, 45, 50],
    SR: [25, 30, 35, 40, 45],
    R: [20, 25, 30, 35, 40],
  };
  const table = maxByRarity[rarity] || maxByRarity.SR;
  const maxLevel = table[lb] ?? 30;
  const raw = Number(customLevel);
  const level = Number.isFinite(raw) && raw >= 1 ? Math.min(maxLevel, Math.round(raw)) : maxLevel;
  return { level, maxLevel };
}

export function buildInventoryExportPayload({
  ownedUmas = [],
  ownedCards = [],
  ownedParents = [],
  arenaStyleOverrides = {},
  customUmas = [],
  customCards = [],
  repo = null,
  exportedAt = new Date().toISOString(),
}) {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt,
    owned_umas: ownedUmas.map((u) => ({
      umaId: u.umaId,
      name: repo?.getUma?.(u.umaId)?.name || u.name || undefined,
      starUnlock: u.starUnlock,
      potentialLevel: u.potentialLevel || 1,
    })),
    owned_cards: ownedCards.map((c) => ({
      cardId: c.cardId,
      name: repo?.getSupportCard?.(c.cardId)?.name || c.name || undefined,
      uncapLevel: c.uncapLevel,
      cardLevel: c.cardLevel,
    })),
    owned_parents: ownedParents.map((p) => ({
      ...p,
      name: repo?.getUma?.(p.umaId)?.name || p.name || undefined,
    })),
    arena_style_overrides:
      arenaStyleOverrides && typeof arenaStyleOverrides === 'object'
        ? { ...arenaStyleOverrides }
        : {},
    custom_umas: Array.isArray(customUmas) ? customUmas : [],
    custom_cards: Array.isArray(customCards) ? customCards : [],
  };
}

function validateCustomUma(item) {
  return Boolean(
    item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id.startsWith('uma_custom_') &&
      typeof item.name === 'string' &&
      item.name.trim()
  );
}

function validateCustomCard(item) {
  return Boolean(
    item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id.startsWith('card_custom_') &&
      typeof item.name === 'string' &&
      item.name.trim()
  );
}

export function parseInventoryImportPayload(
  rawText,
  { repo, sanitizeParentItem, getSupportCardLevel = computeSupportLevel }
) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Cole o código JSON ou selecione um arquivo .json para importar.',
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'JSON inválido. Verifique se o texto ou arquivo não está corrompido.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Formato inválido. O arquivo precisa conter um objeto JSON de inventário.',
    };
  }

  if (
    parsed.schemaVersion !== undefined &&
    (!Number.isInteger(parsed.schemaVersion) || parsed.schemaVersion < 1)
  ) {
    return {
      ok: false,
      error: 'Versão de esquema (schemaVersion) inválida no JSON informado.',
    };
  }

  // Aceita formato v1 canônico (owned_*) e formato legado (umas/cards/parents)
  const rawUmas = Array.isArray(parsed.owned_umas)
    ? parsed.owned_umas
    : Array.isArray(parsed.umas)
      ? parsed.umas
      : Array.isArray(parsed.ownedUmas)
        ? parsed.ownedUmas
        : null;

  const rawCards = Array.isArray(parsed.owned_cards)
    ? parsed.owned_cards
    : Array.isArray(parsed.cards)
      ? parsed.cards
      : Array.isArray(parsed.ownedCards)
        ? parsed.ownedCards
        : null;

  const rawParents = Array.isArray(parsed.owned_parents)
    ? parsed.owned_parents
    : Array.isArray(parsed.parents)
      ? parsed.parents
      : Array.isArray(parsed.ownedParents)
        ? parsed.ownedParents
        : null;

  const rawCustomUmas = Array.isArray(parsed.custom_umas) ? parsed.custom_umas : [];
  const rawCustomCards = Array.isArray(parsed.custom_cards) ? parsed.custom_cards : [];
  const rawArenaOverrides =
    parsed.arena_style_overrides &&
    typeof parsed.arena_style_overrides === 'object' &&
    !Array.isArray(parsed.arena_style_overrides)
      ? parsed.arena_style_overrides
      : null;

  if (
    !rawUmas &&
    !rawCards &&
    !rawParents &&
    rawCustomUmas.length === 0 &&
    rawCustomCards.length === 0 &&
    !rawArenaOverrides
  ) {
    return {
      ok: false,
      error:
        'Nenhuma lista válida (owned_umas, owned_cards, owned_parents, custom_umas ou custom_cards) foi encontrada no JSON.',
    };
  }

  const customUmas = rawCustomUmas.filter(validateCustomUma);
  const customCards = rawCustomCards.filter(validateCustomCard);
  const customUmaById = new Map(customUmas.map((u) => [u.id, u]));
  const customCardById = new Map(customCards.map((c) => [c.id, c]));

  const umaMap = new Map();
  let skippedUmas = 0;
  (rawUmas || []).forEach((item) => {
    const rawId = typeof item === 'string' ? item : item?.umaId || item?.id;
    if (!rawId || typeof rawId !== 'string') {
      skippedUmas += 1;
      return;
    }
    const mappedId = LEGACY_ID_MAP[rawId] || rawId;
    const master = repo?.getUma?.(mappedId) || customUmaById.get(mappedId);
    if (!master) {
      skippedUmas += 1;
      return;
    }
    const minStars = master.baseRarity || 1;
    const rawStar = typeof item === 'object' ? Number(item.starUnlock) : minStars;
    const starUnlock = Math.max(
      minStars,
      Math.min(5, Number.isFinite(rawStar) ? Math.round(rawStar) : minStars)
    );
    const rawPot = typeof item === 'object' ? Number(item.potentialLevel) : 1;
    const potentialLevel = Math.max(
      1,
      Math.min(5, Number.isFinite(rawPot) ? Math.round(rawPot) : 1)
    );

    const existing = umaMap.get(mappedId);
    if (!existing) {
      umaMap.set(mappedId, { umaId: mappedId, starUnlock, potentialLevel });
    } else {
      umaMap.set(mappedId, {
        umaId: mappedId,
        starUnlock: Math.max(existing.starUnlock, starUnlock),
        potentialLevel: Math.max(existing.potentialLevel, potentialLevel),
      });
    }
  });

  const cardMap = new Map();
  let skippedCards = 0;
  (rawCards || []).forEach((item) => {
    const rawId = typeof item === 'string' ? item : item?.cardId || item?.id;
    if (!rawId || typeof rawId !== 'string') {
      skippedCards += 1;
      return;
    }
    const mappedId = LEGACY_ID_MAP[rawId] || rawId;
    const master = repo?.getSupportCard?.(mappedId) || customCardById.get(mappedId);
    if (!master) {
      skippedCards += 1;
      return;
    }
    const rarity = master.rarity || 'SR';
    const rawUncap = typeof item === 'object' ? Number(item.uncapLevel) : 0;
    const uncapLevel = Math.max(
      0,
      Math.min(4, Number.isFinite(rawUncap) ? Math.round(rawUncap) : 0)
    );
    const rawLevel = typeof item === 'object' ? item.cardLevel : null;
    const { level } = getSupportCardLevel(rarity, uncapLevel, rawLevel);

    const existing = cardMap.get(mappedId);
    if (!existing) {
      cardMap.set(mappedId, { cardId: mappedId, uncapLevel, cardLevel: level });
    } else {
      const mergedUncap = Math.max(existing.uncapLevel, uncapLevel);
      const mergedRawLevel = Math.max(existing.cardLevel, level);
      const { level: clampedMergedLv } = getSupportCardLevel(rarity, mergedUncap, mergedRawLevel);
      cardMap.set(mappedId, {
        cardId: mappedId,
        uncapLevel: mergedUncap,
        cardLevel: clampedMergedLv,
      });
    }
  });

  const parentMap = new Map();
  let skippedParents = 0;
  (rawParents || []).forEach((item, idx) => {
    const sanitized = sanitizeParentItem ? sanitizeParentItem(item, idx) : null;
    if (!sanitized) {
      skippedParents += 1;
      return;
    }
    parentMap.set(sanitized.id, sanitized);
  });

  const arenaStyleOverrides = {};
  if (rawArenaOverrides) {
    Object.entries(rawArenaOverrides).forEach(([key, val]) => {
      if (typeof key === 'string' && VALID_ARENA_STYLES.has(val)) {
        arenaStyleOverrides[key] = val;
      }
    });
  }

  const umas = Array.from(umaMap.values());
  const cards = Array.from(cardMap.values());
  const parents = Array.from(parentMap.values());

  if (
    umas.length === 0 &&
    cards.length === 0 &&
    parents.length === 0 &&
    customUmas.length === 0 &&
    customCards.length === 0 &&
    Object.keys(arenaStyleOverrides).length === 0
  ) {
    return {
      ok: false,
      error: 'Nenhuma cavalinha, carta, parente ou item válido encontrado neste arquivo.',
    };
  }

  return {
    ok: true,
    schemaVersion: parsed.schemaVersion || 1,
    umas,
    cards,
    parents,
    arenaStyleOverrides,
    customUmas,
    customCards,
    skippedUmas,
    skippedCards,
    skippedParents,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
  };
}
