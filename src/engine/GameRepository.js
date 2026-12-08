import {
  SYNCED_KEYS,
  runMigrations,
  syncedStore as defaultSyncedStore,
} from '../storage/index.js';
import { getCharacterImageUrl, getSupportCardImageUrl } from './assetUrls.js';
import { setEvolvedSkillsData, setSkillMetaData } from './skills/classify.js';
import {
  buildCharacterSkillsLookup,
  buildSupportTitleLookup,
  mapUmaToolsDataset,
} from './UmaToolsMapper.js';
import { validateMaster } from './validateMaster.js';

let heavyDataCachePromise = null;
let cachedGameMasterData = null;

function loadHeavyGameData() {
  if (!heavyDataCachePromise) {
    heavyDataCachePromise = Promise.all([
      import('../data/game_master.json'),
      import('../data/skill_meta.json'),
      import('../data/support_events_data.json'),
      import('../data/evolved_skills_data.json'),
    ]).then(([masterMod, skillMetaMod, eventsMod, evolvedMod]) => {
      const resolvedMaster = masterMod.default || masterMod || {};
      cachedGameMasterData = resolvedMaster;
      return {
        gameMasterData: resolvedMaster,
        skillMetaData: skillMetaMod.default || skillMetaMod || {},
        supportEventsData: eventsMod.default || eventsMod || {},
        evolvedSkillsData: evolvedMod.default || evolvedMod || {},
      };
    });
  }
  return heavyDataCachePromise;
}

const UMA_MOE_VER_URL = 'https://uma.moe/api/ver';
const UMATOOLS_UMAS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/uma_data.json';
const UMATOOLS_CARDS_URL =
  'https://raw.githubusercontent.com/daftuyda/UmaTools/main/public/assets/support_hints.json';
const UMATOOLS_TITLES_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/supportCards.json';
const UMATOOLS_CHARS_URL =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/data/characters.json';
const REMOTE_FETCH_TIMEOUT_MS = 10000;

async function fetchWithTimeout(url, timeoutMs = REMOTE_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function generateCustomId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}${crypto.randomUUID()}`;
  }
  return `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function safeParseStorage(storage, key, fallback) {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(storage, key, value) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora falha de cota
  }
}

function enrichUmaWithEvolvedSkills(uma, evolvedSkillsData) {
  if (!uma) return uma;
  const rawKey = String(uma.rawId || String(uma.id || '').replace(/^uma_/, ''));
  const evos = evolvedSkillsData?.byUmaRawId?.[rawKey] || [];
  if (!evos.length) {
    return {
      ...uma,
      evolvedSkills: uma.evolvedSkills || [],
    };
  }

  const enrichedAwakening = (uma.awakeningSkills || []).map((sk) => {
    const matchedEvos = evos.filter(
      (ev) =>
        ev.potentialLevel === sk.potentialLevel ||
        (ev.baseSkillName && ev.baseSkillName === sk.skillName)
    );
    return {
      ...sk,
      evolvedSkills: matchedEvos,
      primaryEvolution: matchedEvos[0] || null,
    };
  });

  return {
    ...uma,
    awakeningSkills: enrichedAwakening,
    evolvedSkills: evos,
  };
}

function enrichSupportCardWithEvents(card, supportEventsData) {
  if (!card) return card;
  const rawKey = String(card.rawId || String(card.id || '').replace(/^card_/, ''));
  const evData = supportEventsData?.[rawKey];
  if (!evData) {
    return {
      ...card,
      events: card.events || [],
      energySummary: card.energySummary || null,
      goldSkillInfo: card.goldSkillInfo || null,
    };
  }

  const mergedEffectsByLB = { ...(card.effectsByLB || {}) };
  for (let lb = 0; lb <= 4; lb += 1) {
    const lbKey = String(lb);
    const existing = mergedEffectsByLB[lbKey] || {};
    const extra = evData.energyEffectsByLB?.[lbKey] || {};
    mergedEffectsByLB[lbKey] = {
      ...existing,
      eventRecovery: existing.eventRecovery || extra.eventRecovery || 0,
      eventEffectiveness: existing.eventEffectiveness || extra.eventEffectiveness || 0,
      failureProtection: existing.failureProtection || extra.failureProtection || 0,
      energyCostReduction: existing.energyCostReduction || extra.energyCostReduction || 0,
      witFriendshipRecovery: existing.witFriendshipRecovery || extra.witFriendshipRecovery || 0,
      skillPointBonus: existing.skillPointBonus || extra.skillPointBonus || 0,
    };
  }

  return {
    ...card,
    effectsByLB: mergedEffectsByLB,
    events: card.events?.length ? card.events : evData.events || [],
    energySummary: card.energySummary || evData.energySummary || null,
    goldSkillInfo: card.goldSkillInfo || evData.goldSkillInfo || null,
  };
}

export class GameRepository {
  constructor({
    syncedStore = defaultSyncedStore,
    localStorage: storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null,
  } = {}) {
    this.syncedStore = syncedStore;
    this.localStorage = storage;
    this.scenarios = new Map();
    this.umas = new Map();
    this.supportCards = new Map();
    this.initialized = false;
    this._initPromise = null;
    this._gameMasterData = cachedGameMasterData || { scenarios: [], umas: [], supportCards: [] };
    this._supportEventsData = {};
    this._evolvedSkillsData = {};
    this._syncedCache = {
      synced_umas: [],
      synced_cards: [],
      synced_meta: null,
    };
    this.meta = this._gameMasterData.meta || {
      source: 'uma.moe + daftuyda/UmaTools',
      server: 'global',
      appVersion: '1.36.0',
      resourceVersion: '',
      updatedAt: '',
    };
    // Se a base já estiver em cache em memória, carrega de imediato; caso contrário, init() faz o lazy-load
    if (cachedGameMasterData) {
      this.loadData({
        synced_umas: safeParseStorage(this.localStorage, 'synced_umas', []),
        synced_cards: safeParseStorage(this.localStorage, 'synced_cards', []),
        synced_meta: safeParseStorage(this.localStorage, 'synced_meta', null),
      });
    }
  }

  async init() {
    if (this.initialized) return this;
    if (this._initPromise) return this._initPromise;

    this._initPromise = (async () => {
      const heavyDataPromise = loadHeavyGameData();
      await runMigrations({
        syncedStore: this.syncedStore,
        localStorage: this.localStorage,
      });

      const [stored, heavyData] = await Promise.all([
        this.syncedStore.getMany(SYNCED_KEYS),
        heavyDataPromise,
      ]);

      this._gameMasterData = heavyData.gameMasterData;
      this._supportEventsData = heavyData.supportEventsData;
      this._evolvedSkillsData = heavyData.evolvedSkillsData;
      setSkillMetaData(heavyData.skillMetaData);
      setEvolvedSkillsData(heavyData.evolvedSkillsData);

      const syncedPayload = {
        synced_umas: Array.isArray(stored.synced_umas) ? stored.synced_umas : [],
        synced_cards: Array.isArray(stored.synced_cards) ? stored.synced_cards : [],
        synced_meta:
          stored.synced_meta && typeof stored.synced_meta === 'object' ? stored.synced_meta : null,
      };

      this._syncedCache = syncedPayload;
      this.loadData(syncedPayload);
      this.initialized = true;
      return this;
    })();

    return this._initPromise;
  }

  loadData(syncedOverride = null) {
    this.scenarios.clear();
    this.umas.clear();
    this.supportCards.clear();

    const masterData = this._gameMasterData || {};
    this.meta = masterData.meta || {
      source: 'uma.moe + daftuyda/UmaTools',
      server: 'global',
      appVersion: '1.36.0',
      resourceVersion: '',
      updatedAt: '',
    };

    const evolvedData = this._evolvedSkillsData;
    const eventsData = this._supportEventsData;

    (masterData.scenarios || []).forEach((s) => this.scenarios.set(s.id, s));
    (masterData.umas || []).forEach((u) =>
      this.umas.set(u.id, enrichUmaWithEvolvedSkills(u, evolvedData))
    );
    (masterData.supportCards || []).forEach((c) =>
      this.supportCards.set(c.id, enrichSupportCardWithEvents(c, eventsData))
    );

    const syncedData = syncedOverride || this._syncedCache;
    if (syncedData?.synced_meta) {
      this.meta = syncedData.synced_meta;
    }

    const remoteUmas = Array.isArray(syncedData?.synced_umas) ? syncedData.synced_umas : [];
    const remoteCards = Array.isArray(syncedData?.synced_cards) ? syncedData.synced_cards : [];
    const customUmas = safeParseStorage(this.localStorage, 'custom_umas', []);
    const customCards = safeParseStorage(this.localStorage, 'custom_cards', []);

    [...remoteUmas, ...customUmas].forEach((u) => {
      const bundled = this.umas.get(u.id);
      const needsImageUpgrade = u.rawId && !u.thumb && u.image;
      const upgradedImage = needsImageUpgrade ? getCharacterImageUrl(u.rawId) : u.image;
      const upgradedThumb = needsImageUpgrade ? u.image : u.thumb || bundled?.thumb || '';

      if (!u.baseStatsByStar || !u.awakeningSkills?.length || needsImageUpgrade) {
        this.umas.set(
          u.id,
          enrichUmaWithEvolvedSkills(
            {
              ...u,
              image: upgradedImage || bundled?.image || '',
              thumb: upgradedThumb,
              baseStatsByStar: u.baseStatsByStar || bundled?.baseStatsByStar || {},
              awakeningSkills:
                u.awakeningSkills?.length > 0 ? u.awakeningSkills : bundled?.awakeningSkills || [],
              innateSkills: u.innateSkills?.length > 0 ? u.innateSkills : bundled?.innateSkills || [],
              uniqueSkillName: u.uniqueSkillName || bundled?.uniqueSkillName || '',
            },
            evolvedData
          )
        );
      } else {
        this.umas.set(u.id, enrichUmaWithEvolvedSkills(u, evolvedData));
      }
    });

    [...remoteCards, ...customCards].forEach((c) => {
      if (c.rawId && !c.thumb && c.image) {
        this.supportCards.set(
          c.id,
          enrichSupportCardWithEvents(
            {
              ...c,
              thumb: c.image,
              image: getSupportCardImageUrl(c.rawId),
            },
            eventsData
          )
        );
      } else {
        this.supportCards.set(c.id, enrichSupportCardWithEvents(c, eventsData));
      }
    });
  }

  async fetchRemoteUpdates({ timeoutMs = REMOTE_FETCH_TIMEOUT_MS } = {}) {
    try {
      const [verRes, umasRes, cardsRes, titlesRes, charsRes] = await Promise.all([
        fetchWithTimeout(UMA_MOE_VER_URL, timeoutMs).catch(() => null),
        fetchWithTimeout(UMATOOLS_UMAS_URL, timeoutMs),
        fetchWithTimeout(UMATOOLS_CARDS_URL, timeoutMs),
        fetchWithTimeout(UMATOOLS_TITLES_URL, timeoutMs).catch(() => null),
        fetchWithTimeout(UMATOOLS_CHARS_URL, timeoutMs).catch(() => null),
      ]);

      if (!umasRes?.ok || !cardsRes?.ok) {
        const statusInfo = `umas=${umasRes?.status ?? 'erro'}, cards=${cardsRes?.status ?? 'erro'}`;
        return {
          success: false,
          reason: 'http_error',
          error: `Falha HTTP ao consultar repositórios remotos (${statusInfo}).`,
        };
      }

      const verData = verRes && verRes.ok ? await verRes.json() : {};
      const rawUmas = await umasRes.json();
      const rawCards = await cardsRes.json();
      const rawTitles = titlesRes && titlesRes.ok ? await titlesRes.json() : [];
      const rawChars = charsRes && charsRes.ok ? await charsRes.json() : [];
      const titleLookup = buildSupportTitleLookup(rawTitles);
      const charSkillsLookup = buildCharacterSkillsLookup(rawChars);

      const mapped = mapUmaToolsDataset(rawUmas, rawCards, {
        serverFilter: 'global',
        titleLookup,
        charSkillsLookup,
      });

      const validation = validateMaster({
        scenarios: this.getAllScenarios(),
        umas: mapped.umas,
        supportCards: mapped.supportCards,
      });
      if (!validation.valid) {
        return {
          success: false,
          reason: 'invalid_data',
          error: `Dados remotos inválidos (${validation.errors.length} erro(s)).`,
        };
      }

      const nextMeta = {
        source: 'uma.moe + daftuyda/UmaTools + umamusumedb',
        server: 'global',
        appVersion: verData.app_version || this.meta.appVersion,
        resourceVersion: verData.resource_version || this.meta.resourceVersion,
        updatedAt: verData.updated_at || new Date().toISOString(),
        syncedAt: new Date().toISOString(),
      };

      const syncedPayload = {
        synced_umas: mapped.umas,
        synced_cards: mapped.supportCards,
        synced_meta: nextMeta,
      };

      // Grava os 3 itens sincronizados em uma única transação (tudo ou nada)
      await this.syncedStore.setMany(syncedPayload);
      this._syncedCache = syncedPayload;
      this.loadData(syncedPayload);

      return {
        success: true,
        countUmas: mapped.umas.length,
        countCards: mapped.supportCards.length,
        appVersion: nextMeta.appVersion,
        resourceVersion: nextMeta.resourceVersion,
      };
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      const reason = isTimeout ? 'timeout' : 'network_error';
      const error = isTimeout
        ? `Tempo limite de ${Math.round(timeoutMs / 1000)}s excedido ao sincronizar.`
        : err?.message || 'Erro de rede ao sincronizar.';
      console.warn('Servidor offline. Mantendo dados locais:', error);
      return { success: false, reason, error };
    }
  }

  getCustomUmas() {
    return safeParseStorage(this.localStorage, 'custom_umas', []);
  }

  getCustomCards() {
    return safeParseStorage(this.localStorage, 'custom_cards', []);
  }

  importCustomItems({ customUmas = [], customCards = [], mode = 'merge' } = {}) {
    let nextUmas;
    let nextCards;

    if (mode === 'replace') {
      nextUmas = [...customUmas];
      nextCards = [...customCards];
    } else {
      const umaMap = new Map(this.getCustomUmas().map((u) => [u.id, u]));
      customUmas.forEach((u) => umaMap.set(u.id, u));
      nextUmas = Array.from(umaMap.values());

      const cardMap = new Map(this.getCustomCards().map((c) => [c.id, c]));
      customCards.forEach((c) => cardMap.set(c.id, c));
      nextCards = Array.from(cardMap.values());
    }

    safeWriteStorage(this.localStorage, 'custom_umas', nextUmas);
    safeWriteStorage(this.localStorage, 'custom_cards', nextCards);
    this.loadData();
  }

  addNewMasterUma(umaData) {
    const id = generateCustomId('uma_custom_');
    const newUma = { id, ...umaData };
    this.umas.set(id, newUma);

    const customUmas = this.getCustomUmas();
    customUmas.push(newUma);
    safeWriteStorage(this.localStorage, 'custom_umas', customUmas);
    return newUma;
  }

  addNewMasterCard(cardData) {
    const id = generateCustomId('card_custom_');
    const newCard = { id, ...cardData };
    this.supportCards.set(id, newCard);

    const customCards = this.getCustomCards();
    customCards.push(newCard);
    safeWriteStorage(this.localStorage, 'custom_cards', customCards);
    return newCard;
  }

  getMeta() {
    return this.meta;
  }

  getUma(id) {
    return this.umas.get(id);
  }

  getSupportCard(id) {
    return this.supportCards.get(id);
  }

  getScenario(id) {
    return this.scenarios.get(id);
  }

  getAllScenarios() {
    return Array.from(this.scenarios.values());
  }

  getAllSupportCards() {
    return Array.from(this.supportCards.values());
  }

  getAllUmas() {
    return Array.from(this.umas.values());
  }
}