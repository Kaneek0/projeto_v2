import { GameRepository } from './GameRepository';
import { RecommendationEngine } from './RecommendationEngine';

let workerRepoInstance = null;
let workerEngineInstance = null;
let lastOverlaySig = '';
let activeSyncedData = {};
let activeCustomUmas = [];
let activeCustomCards = [];

const workerMemStorage = {
  getItem: (key) => {
    if (key === 'custom_umas') return JSON.stringify(activeCustomUmas);
    if (key === 'custom_cards') return JSON.stringify(activeCustomCards);
    return null;
  },
  setItem: () => {},
};

const workerMemSyncedStore = {
  getMany: async () => activeSyncedData || {},
  setMany: async () => {},
  get: async (key) => (activeSyncedData ? activeSyncedData[key] : null),
  set: async () => {},
};

export function buildTeamTrialsWorkerPayload(
  repo,
  inventory,
  scenarioId = 'scenario_grandmasters',
  styleOverrides = {}
) {
  let customUmas = [];
  let customCards = [];
  if (repo?.localStorage) {
    try {
      const rawUmas = repo.localStorage.getItem('custom_umas');
      customUmas = rawUmas ? JSON.parse(rawUmas) : [];
    } catch {
      customUmas = [];
    }
    try {
      const rawCards = repo.localStorage.getItem('custom_cards');
      customCards = rawCards ? JSON.parse(rawCards) : [];
    } catch {
      customCards = [];
    }
  }

  return {
    inventory: {
      ownedUmas: Array.isArray(inventory?.ownedUmas) ? inventory.ownedUmas : [],
      ownedCards: Array.isArray(inventory?.ownedCards) ? inventory.ownedCards : [],
      ownedParents: Array.isArray(inventory?.ownedParents) ? inventory.ownedParents : [],
    },
    scenarioId,
    styleOverrides: styleOverrides || {},
    syncedData: repo?._syncedCache || null,
    customUmas: Array.isArray(customUmas) ? customUmas : [],
    customCards: Array.isArray(customCards) ? customCards : [],
  };
}

export async function executeTeamTrialsJob(payload) {
  const {
    inventory,
    scenarioId = 'scenario_grandmasters',
    styleOverrides = {},
    syncedData = null,
    customUmas = [],
    customCards = [],
  } = payload || {};

  activeSyncedData = syncedData || {};
  activeCustomUmas = Array.isArray(customUmas) ? customUmas : [];
  activeCustomCards = Array.isArray(customCards) ? customCards : [];

  const overlaySig = JSON.stringify({
    u: activeCustomUmas.length,
    c: activeCustomCards.length,
    su: activeSyncedData?.synced_umas?.length || 0,
    sc: activeSyncedData?.synced_cards?.length || 0,
  });

  if (!workerRepoInstance) {
    workerRepoInstance = new GameRepository({
      syncedStore: workerMemSyncedStore,
      localStorage: workerMemStorage,
    });
    await workerRepoInstance.init();
    workerEngineInstance = new RecommendationEngine(workerRepoInstance);
    lastOverlaySig = overlaySig;
  } else if (overlaySig !== lastOverlaySig) {
    workerRepoInstance._syncedCache = activeSyncedData;
    workerRepoInstance.loadData(activeSyncedData);
    lastOverlaySig = overlaySig;
  }

  return workerEngineInstance.optimizeTeamTrials(inventory, scenarioId, styleOverrides);
}

let sharedWorker = null;
let nextRequestId = 1;
const pendingRequests = new Map();

function ensureWorker() {
  if (typeof Worker === 'undefined') return null;
  if (sharedWorker) return sharedWorker;
  try {
    sharedWorker = new Worker(new URL('./teamTrials.worker.js', import.meta.url), {
      type: 'module',
    });
    sharedWorker.onmessage = (event) => {
      const { requestId, ok, result, error } = event.data || {};
      const entry = pendingRequests.get(requestId);
      if (!entry) return;
      pendingRequests.delete(requestId);
      if (ok) {
        entry.resolve({ arenaTeam: result, mode: 'worker' });
      } else {
        entry.reject(new Error(error || 'Falha no Web Worker do Team Trials.'));
      }
    };
    sharedWorker.onerror = (err) => {
      const message = err?.message || 'Erro no Web Worker do Team Trials.';
      for (const [reqId, entry] of pendingRequests.entries()) {
        pendingRequests.delete(reqId);
        entry.reject(new Error(message));
      }
      if (sharedWorker) {
        sharedWorker.terminate();
        sharedWorker = null;
      }
    };
    return sharedWorker;
  } catch {
    sharedWorker = null;
    return null;
  }
}

/**
 * Executa a otimização do Team Trials em Web Worker no navegador
 * com fallback síncrono automático quando `Worker` não está disponível (testes/SSR).
 */
export async function optimizeTeamTrialsAsync({
  repo,
  engine,
  inventory,
  scenarioId = 'scenario_grandmasters',
  styleOverrides = {},
}) {
  const payload = buildTeamTrialsWorkerPayload(repo, inventory, scenarioId, styleOverrides);
  const worker = ensureWorker();

  if (!worker) {
    const arenaTeam = engine.optimizeTeamTrials(payload.inventory, scenarioId, styleOverrides);
    return { arenaTeam, mode: 'sync' };
  }

  const requestId = nextRequestId;
  nextRequestId += 1;

  try {
    return await new Promise((resolve, reject) => {
      pendingRequests.set(requestId, { resolve, reject });
      worker.postMessage({ requestId, payload });
    });
  } catch {
    const arenaTeam = engine.optimizeTeamTrials(payload.inventory, scenarioId, styleOverrides);
    return { arenaTeam, mode: 'sync_fallback' };
  }
}
