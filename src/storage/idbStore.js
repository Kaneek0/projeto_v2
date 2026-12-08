const DEFAULT_DB_NAME = 'carotlabs_db';
const DEFAULT_STORE_NAME = 'synced_data';
const DEFAULT_DB_VERSION = 1;

function safeLocalGet(storage, key) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw !== null ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeLocalSet(storage, key, value) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem espaço ou modo restrito
  }
}

function safeLocalRemove(storage, key) {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignora erro em ambiente restrito
  }
}

export function createKeyValueStore({
  dbName = DEFAULT_DB_NAME,
  storeName = DEFAULT_STORE_NAME,
  dbVersion = DEFAULT_DB_VERSION,
  idbFactory = typeof globalThis !== 'undefined' ? globalThis.indexedDB : undefined,
  fallbackStorage = typeof globalThis !== 'undefined' ? globalThis.localStorage : undefined,
} = {}) {
  let dbPromise = null;
  let idbDisabled = !idbFactory;

  function openDb() {
    if (idbDisabled || !idbFactory) return Promise.resolve(null);
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve) => {
      try {
        const request = idbFactory.open(dbName, dbVersion);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName);
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          idbDisabled = true;
          resolve(null);
        };
      } catch {
        idbDisabled = true;
        resolve(null);
      }
    });

    return dbPromise;
  }

  async function runTransaction(mode, executor) {
    const db = await openDb();
    if (!db) return { usedFallback: true, result: null };

    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let output;

        tx.oncomplete = () => resolve({ usedFallback: false, result: output });
        tx.onerror = () => reject(tx.error || new Error('Erro na transação IndexedDB.'));
        tx.onabort = () => reject(tx.error || new Error('Transação IndexedDB abortada.'));

        output = executor(store, tx);
      } catch (err) {
        reject(err);
      }
    });
  }

  return {
    async isUsingIndexedDB() {
      const db = await openDb();
      return Boolean(db);
    },

    async get(key) {
      try {
        const db = await openDb();
        if (!db) return safeLocalGet(fallbackStorage, key);

        return await new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const store = tx.objectStore(storeName);
          const req = store.get(key);
          req.onsuccess = () => resolve(req.result === undefined ? null : req.result);
          req.onerror = () => reject(req.error);
        });
      } catch {
        return safeLocalGet(fallbackStorage, key);
      }
    },

    async getMany(keys) {
      const entries = {};
      try {
        const db = await openDb();
        if (!db) {
          for (const key of keys) {
            entries[key] = safeLocalGet(fallbackStorage, key);
          }
          return entries;
        }

        return await new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const store = tx.objectStore(storeName);
          for (const key of keys) {
            const req = store.get(key);
            req.onsuccess = () => {
              entries[key] = req.result === undefined ? null : req.result;
            };
          }
          tx.oncomplete = () => resolve(entries);
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        for (const key of keys) {
          entries[key] = safeLocalGet(fallbackStorage, key);
        }
        return entries;
      }
    },

    async set(key, value) {
      try {
        const { usedFallback } = await runTransaction('readwrite', (store) => {
          store.put(value, key);
        });
        if (usedFallback) {
          safeLocalSet(fallbackStorage, key, value);
        }
      } catch {
        safeLocalSet(fallbackStorage, key, value);
      }
    },

    // Grava múltiplas chaves em uma única transação IndexedDB (tudo ou nada)
    async setMany(record) {
      const pairs = Object.entries(record || {});
      if (pairs.length === 0) return;

      const db = await openDb();
      if (!db) {
        for (const [k, v] of pairs) {
          safeLocalSet(fallbackStorage, k, v);
        }
        return;
      }

      await runTransaction('readwrite', (store) => {
        for (const [k, v] of pairs) {
          store.put(v, k);
        }
      });
    },

    async remove(key) {
      try {
        const { usedFallback } = await runTransaction('readwrite', (store) => {
          store.delete(key);
        });
        if (usedFallback) {
          safeLocalRemove(fallbackStorage, key);
        }
      } catch {
        safeLocalRemove(fallbackStorage, key);
      }
    },

    async close() {
      if (!dbPromise) return;
      const db = await dbPromise;
      if (db && typeof db.close === 'function') {
        db.close();
      }
      dbPromise = null;
    },
  };
}

export const syncedStore = createKeyValueStore();
