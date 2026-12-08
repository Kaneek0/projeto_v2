import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameRepository } from '../../engine/GameRepository.js';
import {
  CURRENT_SCHEMA_VERSION,
  SCHEMA_VERSION_KEY,
  buildInventoryExportPayload,
  createKeyValueStore,
  parseInventoryImportPayload,
} from '../index.js';

// Mock determinístico de IndexedDB em memória com controle de transações
function createMockIndexedDB() {
  const stores = new Map();
  let transactionCount = 0;

  function makeDb(storeName = 'synced_data') {
    if (!stores.has(storeName)) stores.set(storeName, new Map());
    return {
      objectStoreNames: {
        contains: (name) => stores.has(name),
      },
      createObjectStore: (name) => {
        if (!stores.has(name)) stores.set(name, new Map());
        return {};
      },
      close: () => {},
      transaction: (name, _mode) => {
        transactionCount += 1;
        const backing = stores.get(name) || new Map();
        stores.set(name, backing);
        const pendingOps = [];
        const tx = {
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: null,
          objectStore: () => ({
            get: (key) => {
              const req = { result: undefined, onsuccess: null, onerror: null };
              pendingOps.push(() => {
                req.result = backing.has(key) ? backing.get(key) : undefined;
                if (req.onsuccess) req.onsuccess();
              });
              return req;
            },
            put: (value, key) => {
              const req = { onsuccess: null, onerror: null };
              pendingOps.push(() => {
                backing.set(key, value);
                if (req.onsuccess) req.onsuccess();
              });
              return req;
            },
            delete: (key) => {
              const req = { onsuccess: null, onerror: null };
              pendingOps.push(() => {
                backing.delete(key);
                if (req.onsuccess) req.onsuccess();
              });
              return req;
            },
          }),
        };
        queueMicrotask(() => {
          for (const op of pendingOps) op();
          if (tx.oncomplete) tx.oncomplete();
        });
        return tx;
      },
    };
  }

  return {
    factory: {
      open: () => {
        const db = makeDb();
        const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null };
        queueMicrotask(() => {
          if (req.onupgradeneeded) req.onupgradeneeded();
          if (req.onsuccess) req.onsuccess();
        });
        return req;
      },
    },
    getStoreMap: (name = 'synced_data') => stores.get(name) || new Map(),
    getTransactionCount: () => transactionCount,
    resetTransactionCount: () => {
      transactionCount = 0;
    },
  };
}

describe('Persistência Fase 3 (IndexedDB, migrações, custom UUIDs e export/import)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('primeiro uso: inicializa com dados embutidos e grava schema version', async () => {
    const mockIdb = createMockIndexedDB();
    const store = createKeyValueStore({
      idbFactory: mockIdb.factory,
      fallbackStorage: localStorage,
    });
    const repo = new GameRepository({ syncedStore: store, localStorage });

    await repo.init();

    expect(repo.initialized).toBe(true);
    expect(repo.getAllUmas().length).toBeGreaterThan(100);
    expect(repo.getAllSupportCards().length).toBeGreaterThan(200);
    expect(localStorage.getItem(SCHEMA_VERSION_KEY)).toBe(String(CURRENT_SCHEMA_VERSION));
  });

  it('migra localStorage legado para IndexedDB em transação única e cria backup', async () => {
    const legacyUma = {
      id: 'uma_999001',
      rawId: '999001',
      name: 'Legacy Synced Uma',
      title: 'Migrated',
      baseRarity: 3,
      surfaceAptitude: { Turf: 'A', Dirt: 'G' },
      distanceAptitude: { Sprint: 'A', Mile: 'A', Medium: 'A', Long: 'B' },
      styleAptitude: { FrontRunner: 'A', PaceChaser: 'A', LateBloomer: 'B', EndRunner: 'C' },
      statGains: { Speed: 20, Stamina: 0, Power: 10, Guts: 0, Wisdom: 0 },
    };
    const legacyMeta = {
      source: 'legacy-test',
      server: 'global',
      appVersion: '1.99.0',
      resourceVersion: '99999',
      updatedAt: '2026-01-01T00:00:00Z',
    };

    localStorage.setItem('synced_umas', JSON.stringify([legacyUma]));
    localStorage.setItem('synced_cards', JSON.stringify([]));
    localStorage.setItem('synced_meta', JSON.stringify(legacyMeta));
    localStorage.setItem('umaoptima_owned_umas', JSON.stringify([{ umaId: 'uma_100201', starUnlock: 4 }]));

    const mockIdb = createMockIndexedDB();
    const store = createKeyValueStore({
      idbFactory: mockIdb.factory,
      fallbackStorage: localStorage,
    });
    const repo = new GameRepository({ syncedStore: store, localStorage });

    await repo.init();

    // Verifica migração para IndexedDB e remoção das chaves legadas do localStorage
    const idbMap = mockIdb.getStoreMap();
    expect(idbMap.get('synced_umas')).toEqual([legacyUma]);
    expect(idbMap.get('synced_meta')).toEqual(legacyMeta);
    expect(localStorage.getItem('synced_umas')).toBeNull();
    expect(localStorage.getItem('synced_cards')).toBeNull();
    expect(localStorage.getItem('synced_meta')).toBeNull();

    // Inventário permanece no localStorage
    expect(localStorage.getItem('umaoptima_owned_umas')).toContain('uma_100201');

    // Backup pré-migração criado
    const backupKey = Object.keys(localStorage).find((k) => k.startsWith('umaoptima_backup_v0_'));
    expect(backupKey).toBeTruthy();
    expect(localStorage.getItem(SCHEMA_VERSION_KEY)).toBe(String(CURRENT_SCHEMA_VERSION));

    // Dados sincronizados disponíveis no repositório
    expect(repo.getUma('uma_999001')?.name).toBe('Legacy Synced Uma');
    expect(repo.getMeta().appVersion).toBe('1.99.0');
  });

  it('após sync e offline: grava os 3 registros em uma transação e mantém dados quando offline', async () => {
    const mockIdb = createMockIndexedDB();
    const store = createKeyValueStore({
      idbFactory: mockIdb.factory,
      fallbackStorage: localStorage,
    });
    const repo = new GameRepository({ syncedStore: store, localStorage });
    await repo.init();

    const rawUma = {
      UmaId: 888001,
      UmaName: 'Synced Remote Uma',
      UmaNickname: 'Remote',
      UmaImage: '/img/u.png',
      UmaServer: 'global',
      UmaBaseStars: 3,
      UmaAptitudes: {
        Surface: { Turf: 'A', Dirt: 'G' },
        Distance: { Short: 'A', Mile: 'A', Medium: 'A', Long: 'B' },
        Strategy: { Front: 'A', Pace: 'A', Late: 'B', End: 'C' },
      },
      UmaStatBonuses: { Speed: 20, Stamina: 0, Power: 10, Guts: 0, Wit: 0 },
    };
    const rawCard = {
      SupportId: 888002,
      SupportName: 'Synced Remote Card (SSR)',
      SupportImage: '/img/c.png',
      SupportType: 'Speed',
      SupportRarity: 'SSR',
      SupportServer: 'global',
      SupportHints: [],
      SupportEffects: [{ id: 1, values: [10, 15, 20, 25, 30, 35, 35, 35, 35, 35, 35] }],
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('uma.moe/api/ver')) {
        return { ok: true, json: async () => ({ app_version: '2.0.0', resource_version: '20000' }) };
      }
      if (target.includes('uma_data.json')) {
        return { ok: true, json: async () => [rawUma] };
      }
      if (target.includes('support_hints.json')) {
        return { ok: true, json: async () => [rawCard] };
      }
      return { ok: true, json: async () => [] };
    });

    mockIdb.resetTransactionCount();
    const syncRes = await repo.fetchRemoteUpdates();
    expect(syncRes.success).toBe(true);
    // Todos os 3 itens gravados em exatamente 1 transação IndexedDB
    expect(mockIdb.getTransactionCount()).toBe(1);

    // Nova instância recarrega do IndexedDB
    const repo2 = new GameRepository({ syncedStore: store, localStorage });
    await repo2.init();
    expect(repo2.getUma('uma_888001')?.name).toBe('Synced Remote Uma');
    expect(repo2.getSupportCard('card_888002')?.name).toBe('Synced Remote Card (SSR)');
    expect(repo2.getMeta().appVersion).toBe('2.0.0');

    // Simula modo offline — falha de rede preserva dados sincronizados
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    const offlineRes = await repo2.fetchRemoteUpdates();
    expect(offlineRes.success).toBe(false);
    expect(offlineRes.reason).toBe('network_error');
    expect(repo2.getUma('uma_888001')?.name).toBe('Synced Remote Uma');
    warnSpy.mockRestore();
  });

  it('gera IDs customizados com crypto.randomUUID mantendo os prefixos', () => {
    const repo = new GameRepository({ localStorage });
    const uma = repo.addNewMasterUma({ name: 'Custom Uma' });
    const card = repo.addNewMasterCard({ name: 'Custom Card' });

    expect(uma.id).toMatch(/^uma_custom_[0-9a-f-]{36}$/i);
    expect(card.id).toMatch(/^card_custom_[0-9a-f-]{36}$/i);
  });

  it('valida importação inválida e realiza roundtrip completo de exportação/importação', async () => {
    const repo = new GameRepository({ localStorage });
    await repo.init();

    expect(parseInventoryImportPayload('', { repo }).ok).toBe(false);
    expect(parseInventoryImportPayload('{json quebrado', { repo }).ok).toBe(false);
    expect(parseInventoryImportPayload('[]', { repo }).ok).toBe(false);
    expect(parseInventoryImportPayload('{"schemaVersion": -1, "owned_umas": []}', { repo }).ok).toBe(
      false
    );
    expect(parseInventoryImportPayload('{"foo": "bar"}', { repo }).ok).toBe(false);

    const payload = buildInventoryExportPayload({
      ownedUmas: [{ umaId: 'uma_100201', starUnlock: 4, potentialLevel: 5 }],
      ownedCards: [{ cardId: 'card_30028', uncapLevel: 4, cardLevel: 50 }],
      ownedParents: [],
      arenaStyleOverrides: { turfMile: 'FrontRunner' },
      customUmas: [{ id: 'uma_custom_abc', name: 'Minha Uma Custom', baseRarity: 3 }],
      customCards: [{ id: 'card_custom_xyz', name: 'Minha Carta Custom', rarity: 'SSR' }],
      repo,
      exportedAt: '2026-12-07T00:00:00.000Z',
    });

    expect(Object.keys(payload)).toEqual([
      'schemaVersion',
      'exportedAt',
      'owned_umas',
      'owned_cards',
      'owned_parents',
      'arena_style_overrides',
      'custom_umas',
      'custom_cards',
    ]);

    const parsed = parseInventoryImportPayload(JSON.stringify(payload), { repo });
    expect(parsed.ok).toBe(true);
    expect(parsed.umas).toHaveLength(1);
    expect(parsed.cards).toHaveLength(1);
    expect(parsed.arenaStyleOverrides).toEqual({ turfMile: 'FrontRunner' });
    expect(parsed.customUmas).toHaveLength(1);
    expect(parsed.customCards).toHaveLength(1);
  });
});
