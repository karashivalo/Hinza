/* eslint-disable no-restricted-globals */
// Offline map tile caching handler imported by the Workbox service worker.
// Defaults mirror src/data/mapConfig.ts and are overridden at runtime via /sw-tiles-config.js or postMessage.

const TILE_CONFIG = Object.assign(
  {
    cacheName: 'imvura-map-tiles-v1',
    metaDbName: 'imvura_map_tiles_meta',
    maxCacheBytes: 50 * 1024 * 1024,
    maxAgeDays: 30,
    assetPrefix: '/map-assets/',
  },
  self.__IMVURA_MAP_CONFIG__ || {}
);

const META_STORE_TILES = 'tiles';
const META_STORE_CONFIG = 'config';
let cleanupScheduled = false;

function openTileMetaDb() {
  if (!self.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = self.indexedDB.open(TILE_CONFIG.metaDbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(META_STORE_TILES)) {
          db.createObjectStore(META_STORE_TILES, { keyPath: 'url' });
        }
        if (!db.objectStoreNames.contains(META_STORE_CONFIG)) {
          db.createObjectStore(META_STORE_CONFIG, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function recordTileMeta(url, size, touchOnly) {
  const db = await openTileMetaDb();
  if (!db) return;
  const now = Date.now();
  try {
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(META_STORE_TILES, 'readwrite');
        const store = tx.objectStore(META_STORE_TILES);
        if (touchOnly) {
          const getReq = store.get(url);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (existing) {
              existing.lastAccess = now;
              store.put(existing);
            } else {
              store.put({ url, size: size || 18432, cachedAt: now, lastAccess: now });
            }
          };
        } else {
          store.put({ url, size: size || 18432, cachedAt: now, lastAccess: now });
        }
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

async function cleanupTileCache() {
  const db = await openTileMetaDb();
  if (!db) return;
  try {
    const records = await new Promise((resolve) => {
      try {
        const tx = db.transaction(META_STORE_TILES, 'readonly');
        const req = tx.objectStore(META_STORE_TILES).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });

    if (!records.length) return;
    const maxAgeMs = TILE_CONFIG.maxAgeDays * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const toDelete = [];
    const kept = [];

    for (const r of records) {
      if (!isMapAssetUrl(r.url) || now - r.cachedAt > maxAgeMs) {
        toDelete.push(r.url);
      } else {
        kept.push(r);
      }
    }

    kept.sort((a, b) => a.lastAccess - b.lastAccess);
    let totalBytes = kept.reduce((sum, r) => sum + (r.size || 0), 0);

    while (totalBytes > TILE_CONFIG.maxCacheBytes && kept.length > 0) {
      const oldest = kept.shift();
      totalBytes -= oldest.size || 0;
      toDelete.push(oldest.url);
    }

    if (!toDelete.length) return;

    const cache = await caches.open(TILE_CONFIG.cacheName);
    await Promise.all(toDelete.map((u) => cache.delete(u)));

    await new Promise((resolve) => {
      try {
        const tx = db.transaction(META_STORE_TILES, 'readwrite');
        const store = tx.objectStore(META_STORE_TILES);
        for (const u of toDelete) {
          store.delete(u);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Ignore cleanup errors
  } finally {
    db.close();
  }
}

function scheduleCleanup() {
  if (cleanupScheduled) return;
  cleanupScheduled = true;
  setTimeout(() => {
    cleanupScheduled = false;
    void cleanupTileCache();
  }, 1500);
}

function isMapAssetUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.origin === self.location.origin &&
      parsed.pathname.startsWith(TILE_CONFIG.assetPrefix)
    );
  } catch {
    return false;
  }
}

async function handleTileFetch(event) {
  const request = event.request;
  const cache = await caches.open(TILE_CONFIG.cacheName);
  const cached = await cache.match(request.url);
  const isOnline = typeof self.navigator === 'undefined' ? true : self.navigator.onLine !== false;

  if (cached) {
    event.waitUntil(recordTileMeta(request.url, 0, true));
    if (isOnline) {
      // Stale-while-revalidate: refresh in background when back online
      event.waitUntil(
        fetch(request.url, { mode: 'cors' })
          .then(async (netRes) => {
            if (netRes && netRes.ok) {
              const cacheClone = netRes.clone();
              const blob = await netRes.blob();
              const size = blob.size || 20480;
              await cache.put(request.url, cacheClone);
              await recordTileMeta(request.url, size, false);
              scheduleCleanup();
            }
          })
          .catch(() => {})
      );
    }
    return cached;
  }

  if (!isOnline) {
    return new Response('', { status: 404, statusText: 'Tile not cached offline' });
  }

  try {
    const networkRes = await fetch(request.url, { mode: 'cors' });
    if (networkRes && networkRes.ok) {
      const cacheClone = networkRes.clone();
      const sizeClone = networkRes.clone();
      event.waitUntil(
        cache
          .put(request.url, cacheClone)
          .then(() => sizeClone.blob())
          .then((blob) => recordTileMeta(request.url, blob.size || 20480, false))
          .then(() => scheduleCleanup())
          .catch(() => {})
      );
    }
    return networkRes;
  } catch {
    return new Response('', { status: 404, statusText: 'Tile unavailable offline' });
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'IMVURA_TILE_CONFIG' && event.data.config) {
    Object.assign(TILE_CONFIG, event.data.config);
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!isMapAssetUrl(event.request.url)) return;
  event.respondWith(handleTileFetch(event));
});
