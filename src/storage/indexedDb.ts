import type { DiaryEntry, ImvuraChatMessage, PersonalProfile, PersonalReading } from '../types';

const DB_NAME = 'imvura_personal_db';
const DB_VERSION = 1;
const STORE_READINGS = 'readings';
const STORE_DIARY = 'diary';
const STORE_KV = 'kv';

export interface IndexedDbSnapshot {
  readings: PersonalReading[];
  diary: DiaryEntry[];
  profile: PersonalProfile | null;
  language: 'rw' | 'en' | null;
  theme: 'standard' | 'sunlight' | 'dark' | null;
  chat: ImvuraChatMessage[] | null;
  pendingSyncIds: string[] | null;
  hasAnyIdbData: boolean;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_READINGS)) {
          db.createObjectStore(STORE_READINGS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_DIARY)) {
          db.createObjectStore(STORE_DIARY, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function replaceStoreItems<T>(
  db: IDBDatabase,
  storeName: string,
  items: T[]
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveReadingsToIDB(readings: PersonalReading[]): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await replaceStoreItems(db, STORE_READINGS, readings);
  } finally {
    db.close();
  }
}

export async function saveDiaryToIDB(entries: DiaryEntry[]): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await replaceStoreItems(db, STORE_DIARY, entries);
  } finally {
    db.close();
  }
}

export async function saveKvToIDB(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).put({ key, value });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } finally {
    db.close();
  }
}

export async function loadKvFromIDB<T = unknown>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  try {
    return await new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readonly');
        const req = tx.objectStore(STORE_KV).get(key);
        req.onsuccess = () => {
          const res = req.result as { key: string; value: T } | undefined;
          resolve(res && 'value' in res ? res.value : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } finally {
    db.close();
  }
}

export async function loadSnapshotFromIDB(): Promise<IndexedDbSnapshot | null> {
  const db = await openDb();
  if (!db) return null;
  try {
    const [readings, diary, kvRows] = await Promise.all([
      readAllFromStore<PersonalReading>(db, STORE_READINGS),
      readAllFromStore<DiaryEntry>(db, STORE_DIARY),
      readAllFromStore<{ key: string; value: unknown }>(db, STORE_KV),
    ]);

    const kvMap = new Map<string, unknown>();
    for (const row of kvRows) {
      if (row && typeof row.key === 'string') {
        kvMap.set(row.key, row.value);
      }
    }

    const profile = (kvMap.get('profile') as PersonalProfile | undefined) ?? null;
    const rawLang = kvMap.get('language');
    const language = rawLang === 'rw' || rawLang === 'en' ? rawLang : null;
    const rawTheme = kvMap.get('theme');
    const theme =
      rawTheme === 'standard' || rawTheme === 'sunlight' || rawTheme === 'dark'
        ? rawTheme
        : null;
    const rawChat = kvMap.get('chat');
    const chat = Array.isArray(rawChat) ? (rawChat as ImvuraChatMessage[]) : null;
    const rawPending = kvMap.get('pendingSyncIds');
    const pendingSyncIds = Array.isArray(rawPending)
      ? rawPending.filter((id): id is string => typeof id === 'string')
      : null;

    return {
      readings: readings.sort((a, b) => a.recorded_at.localeCompare(b.recorded_at)),
      diary: diary.sort((a, b) => b.date.localeCompare(a.date)),
      profile,
      language,
      theme,
      chat,
      pendingSyncIds,
      hasAnyIdbData: readings.length > 0 || diary.length > 0 || kvRows.length > 0,
    };
  } finally {
    db.close();
  }
}

export async function clearAllIDB(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    await Promise.all([
      replaceStoreItems(db, STORE_READINGS, []),
      replaceStoreItems(db, STORE_DIARY, []),
      replaceStoreItems(db, STORE_KV, []),
    ]);
  } finally {
    db.close();
  }
}
