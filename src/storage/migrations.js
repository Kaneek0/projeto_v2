export const SCHEMA_VERSION_KEY = 'umaoptima_schema_version';
export const CURRENT_SCHEMA_VERSION = 1;
export const SYNCED_KEYS = ['synced_umas', 'synced_cards', 'synced_meta'];

const LEGACY_BACKUP_KEYS = [
  'umaoptima_owned_umas',
  'umaoptima_owned_cards',
  'umaoptima_owned_parents',
  'umaoptima_arena_style_overrides',
  'umaoptima_theme',
  'custom_umas',
  'custom_cards',
  ...SYNCED_KEYS,
];

function safeReadJson(storage, key) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw !== null ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function createPreMigrationBackup(fromVersion, storage, now = Date.now()) {
  if (!storage) return null;
  const snapshot = {};
  let hasAnyData = false;

  for (const key of LEGACY_BACKUP_KEYS) {
    const raw = storage.getItem(key);
    if (raw !== null) {
      snapshot[key] = safeReadJson(storage, key) ?? raw;
      hasAnyData = true;
    }
  }

  if (!hasAnyData) return null;

  const backupKey = `umaoptima_backup_v${fromVersion}_${now}`;
  try {
    storage.setItem(
      backupKey,
      JSON.stringify({
        schemaVersion: fromVersion,
        createdAt: new Date(now).toISOString(),
        data: snapshot,
      })
    );
    return backupKey;
  } catch {
    return null;
  }
}

export const MIGRATIONS = [
  {
    toVersion: 1,
    description:
      'Migra synced_umas, synced_cards e synced_meta do localStorage legado para IndexedDB em transação única.',
    async up({ syncedStore, localStorage: storage }) {
      if (!storage || !syncedStore) return;
      const legacyUmas = safeReadJson(storage, 'synced_umas');
      const legacyCards = safeReadJson(storage, 'synced_cards');
      const legacyMeta = safeReadJson(storage, 'synced_meta');

      const hasLegacySynced =
        legacyUmas !== null || legacyCards !== null || legacyMeta !== null;

      if (!hasLegacySynced) return;

      const usingIdb = await syncedStore.isUsingIndexedDB();
      await syncedStore.setMany({
        synced_umas: Array.isArray(legacyUmas) ? legacyUmas : [],
        synced_cards: Array.isArray(legacyCards) ? legacyCards : [],
        synced_meta: legacyMeta && typeof legacyMeta === 'object' ? legacyMeta : null,
      });

      // Só remove chaves legadas do localStorage quando o armazenamento principal é IndexedDB
      if (usingIdb) {
        for (const key of SYNCED_KEYS) {
          try {
            storage.removeItem(key);
          } catch {
            // Ignora
          }
        }
      }
    },
  },
];

export async function runMigrations({
  syncedStore,
  localStorage: storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null,
  now = () => Date.now(),
} = {}) {
  if (!storage) {
    return {
      previousVersion: CURRENT_SCHEMA_VERSION,
      currentVersion: CURRENT_SCHEMA_VERSION,
      applied: [],
      backupKey: null,
    };
  }

  const rawVer = storage.getItem(SCHEMA_VERSION_KEY);
  const previousVersion = rawVer !== null && Number.isFinite(Number(rawVer)) ? Number(rawVer) : 0;

  if (previousVersion >= CURRENT_SCHEMA_VERSION) {
    return {
      previousVersion,
      currentVersion: previousVersion,
      applied: [],
      backupKey: null,
    };
  }

  const pending = MIGRATIONS.filter((m) => m.toVersion > previousVersion).sort(
    (a, b) => a.toVersion - b.toVersion
  );

  const backupKey =
    pending.length > 0 ? createPreMigrationBackup(previousVersion, storage, now()) : null;

  const applied = [];
  let version = previousVersion;

  for (const migration of pending) {
    await migration.up({ syncedStore, localStorage: storage });
    version = migration.toVersion;
    try {
      storage.setItem(SCHEMA_VERSION_KEY, String(version));
    } catch {
      // Ignora erro de cota
    }
    applied.push(migration.toVersion);
  }

  if (version < CURRENT_SCHEMA_VERSION) {
    version = CURRENT_SCHEMA_VERSION;
    try {
      storage.setItem(SCHEMA_VERSION_KEY, String(version));
    } catch {
      // Ignora
    }
  }

  return {
    previousVersion,
    currentVersion: version,
    applied,
    backupKey,
  };
}
