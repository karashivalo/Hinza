import {
  MAP_ASSET_PREFIX,
  MAP_DEFAULTS,
  MAP_OFFLINE_CONFIG,
  MAP_STYLE_URL,
} from '../data/mapConfig';
import { loadKvFromIDB, saveKvToIDB } from './indexedDb';

export interface SavedMapView {
  lat: number;
  lng: number;
  zoom: number;
}

export interface OfflineTileCacheStats {
  tileCount: number;
  totalBytes: number;
}

export interface TileMetaRecord {
  url: string;
  size: number;
  cachedAt: number;
  lastAccess: number;
}

const LAST_MAP_VIEW_STORAGE_KEY = 'rainmap_last_map_view';
const META_STORE_TILES = 'tiles';
const META_STORE_CONFIG = 'config';
const META_DB_VERSION = 1;

function parseSavedMapView(rawObj: unknown): SavedMapView | null {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const parsed = rawObj as Partial<SavedMapView>;
  if (
    typeof parsed.lat === 'number' &&
    Number.isFinite(parsed.lat) &&
    typeof parsed.lng === 'number' &&
    Number.isFinite(parsed.lng) &&
    typeof parsed.zoom === 'number' &&
    Number.isFinite(parsed.zoom)
  ) {
    const clampedZoom = Math.max(
      MAP_DEFAULTS.minZoom,
      Math.min(MAP_DEFAULTS.maxZoom, parsed.zoom)
    );
    return {
      lat: parsed.lat,
      lng: parsed.lng,
      zoom: clampedZoom,
    };
  }
  return null;
}

/**
 * Loads the last saved map center & zoom.
 * Safely ignores any legacy `layer: "satellite"` property from older saves.
 */
export function loadLastMapView(): SavedMapView | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LAST_MAP_VIEW_STORAGE_KEY);
    if (!raw) return null;
    return parseSavedMapView(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function loadLastMapViewFromIDB(): Promise<SavedMapView | null> {
  try {
    const value = await loadKvFromIDB<unknown>('lastMapView');
    return parseSavedMapView(value);
  } catch {
    return null;
  }
}

export function saveLastMapView(view: SavedMapView): void {
  if (typeof window === 'undefined') return;
  const clean: SavedMapView = {
    lat: Math.round(view.lat * 100000) / 100000,
    lng: Math.round(view.lng * 100000) / 100000,
    zoom: Math.max(MAP_DEFAULTS.minZoom, Math.min(MAP_DEFAULTS.maxZoom, view.zoom)),
  };
  try {
    localStorage.setItem(LAST_MAP_VIEW_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore localStorage quota issues
  }
  void saveKvToIDB('lastMapView', clean);
}

function openTileMetaDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(
        MAP_OFFLINE_CONFIG.metaDbName,
        META_DB_VERSION
      );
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

function isStandardTileUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return (
      typeof window !== 'undefined' &&
      parsed.origin === window.location.origin &&
      parsed.pathname.startsWith(MAP_ASSET_PREFIX)
    );
  } catch {
    return false;
  }
}

async function pruneNonStandardTiles(records: TileMetaRecord[]): Promise<TileMetaRecord[]> {
  const staleUrls = records.filter((r) => !isStandardTileUrl(r.url)).map((r) => r.url);
  if (staleUrls.length === 0) return records;

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(MAP_OFFLINE_CONFIG.cacheName);
      await Promise.all(staleUrls.map((url) => cache.delete(url)));
    } catch {
      // Ignore CacheStorage deletion errors
    }
  }

  const db = await openTileMetaDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(META_STORE_TILES, 'readwrite');
          const store = tx.objectStore(META_STORE_TILES);
          for (const url of staleUrls) {
            store.delete(url);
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

  return records.filter((r) => isStandardTileUrl(r.url));
}

export async function syncTileConfigToServiceWorker(): Promise<void> {
  const payload = {
    cacheName: MAP_OFFLINE_CONFIG.cacheName,
    metaDbName: MAP_OFFLINE_CONFIG.metaDbName,
    maxCacheBytes: MAP_OFFLINE_CONFIG.maxCacheBytes,
    maxAgeDays: MAP_OFFLINE_CONFIG.maxAgeDays,
    assetPrefix: MAP_OFFLINE_CONFIG.assetPrefix,
  };

  const db = await openTileMetaDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(META_STORE_CONFIG, 'readwrite');
        tx.objectStore(META_STORE_CONFIG).put({ key: 'offlineConfig', value: payload });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } finally {
      db.close();
    }
  }

  if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
    try {
      navigator.serviceWorker.controller.postMessage({
        type: 'IMVURA_TILE_CONFIG',
        config: payload,
      });
    } catch {
      // Ignore postMessage errors
    }
  }
}

async function readAllTileMeta(): Promise<TileMetaRecord[]> {
  const db = await openTileMetaDb();
  if (!db) return [];
  try {
    return await new Promise<TileMetaRecord[]>((resolve) => {
      try {
        const tx = db.transaction(META_STORE_TILES, 'readonly');
        const req = tx.objectStore(META_STORE_TILES).getAll();
        req.onsuccess = () =>
          resolve(Array.isArray(req.result) ? (req.result as TileMetaRecord[]) : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  } finally {
    db.close();
  }
}

async function upsertTileMeta(record: TileMetaRecord): Promise<void> {
  const db = await openTileMetaDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(META_STORE_TILES, 'readwrite');
        tx.objectStore(META_STORE_TILES).put(record);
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

export async function enforceTileCacheLimits(): Promise<void> {
  const maxBytes = MAP_OFFLINE_CONFIG.maxCacheBytes;
  const maxAgeMs = MAP_OFFLINE_CONFIG.maxAgeDays * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const records = await pruneNonStandardTiles(await readAllTileMeta());
  if (records.length === 0) return;

  const toDelete: string[] = [];
  const remaining: TileMetaRecord[] = [];

  for (const r of records) {
    if (now - r.cachedAt > maxAgeMs) {
      toDelete.push(r.url);
    } else {
      remaining.push(r);
    }
  }

  remaining.sort((a, b) => a.lastAccess - b.lastAccess);
  let totalBytes = remaining.reduce((sum, r) => sum + (r.size || 0), 0);

  while (totalBytes > maxBytes && remaining.length > 0) {
    const oldest = remaining.shift()!;
    totalBytes -= oldest.size || 0;
    toDelete.push(oldest.url);
  }

  if (toDelete.length === 0) return;

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(MAP_OFFLINE_CONFIG.cacheName);
      await Promise.all(toDelete.map((url) => cache.delete(url)));
    } catch {
      // Ignore CacheStorage deletion errors
    }
  }

  const db = await openTileMetaDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(META_STORE_TILES, 'readwrite');
          const store = tx.objectStore(META_STORE_TILES);
          for (const url of toDelete) {
            store.delete(url);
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
}

export async function getSavedMapCacheStats(): Promise<OfflineTileCacheStats> {
  const records = await pruneNonStandardTiles(await readAllTileMeta());
  if (records.length > 0) {
    const totalBytes = records.reduce((sum, r) => sum + (r.size || 0), 0);
    return {
      tileCount: records.length,
      totalBytes,
    };
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(MAP_OFFLINE_CONFIG.cacheName);
      const keys = await cache.keys();
      const standardKeys = keys.filter((req) => isStandardTileUrl(req.url));
      if (standardKeys.length > 0) {
        return {
          tileCount: standardKeys.length,
          totalBytes: standardKeys.length * MAP_OFFLINE_CONFIG.estimatedTileBytes,
        };
      }
    } catch {
      // Ignore
    }
  }

  return { tileCount: 0, totalBytes: 0 };
}

export async function clearSavedMapTiles(): Promise<void> {
  if (typeof caches === 'undefined') {
    throw new Error('Offline map storage is unavailable in this browser.');
  }
  await caches.delete(MAP_OFFLINE_CONFIG.cacheName);

  const db = await openTileMetaDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(META_STORE_TILES, 'readwrite');
          tx.objectStore(META_STORE_TILES).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Could not clear offline map metadata.'));
          tx.onabort = () => reject(tx.error ?? new Error('Clearing offline map metadata was aborted.'));
        } catch (error) {
          reject(error);
        }
      });
    } finally {
      db.close();
    }
  }
}

export function formatBytesCompact(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) {
    return `${mb.toFixed(1)} MB`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

function lonToTileX(lon: number, zoom: number): number {
  return Math.floor(((lon + 180) / 360) * Math.pow(2, zoom));
}

function latToTileY(lat: number, zoom: number): number {
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const rad = (clampedLat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
      Math.pow(2, zoom)
  );
}

export interface OfflineAreaPlan {
  urls: string[];
  estimatedBytes: number;
  exceedsLimit: boolean;
}

interface TileJson {
  tiles?: string[];
  minzoom?: number;
  maxzoom?: number;
}

interface StyleSource {
  url?: string;
  tiles?: string[];
  minzoom?: number;
  maxzoom?: number;
}

interface MapStyle {
  sources?: Record<string, StyleSource>;
  sprite?: string;
  glyphs?: string;
  layers?: Array<{ layout?: Record<string, unknown> }>;
}

function isMapTileUrl(url: string): boolean {
  try {
    const path = new URL(url).pathname;
    return /\/\d+\/\d+\/\d+\.(pbf|png)$/.test(path);
  } catch {
    return false;
  }
}

function resolveAssetUrl(url: string): string {
  return new URL(url, window.location.origin).toString();
}

async function fetchMapJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Map provider request failed (${response.status}): ${url}`);
  }
  return (await response.json()) as T;
}

function tileUrl(template: string, z: number, x: number, y: number): string {
  return resolveAssetUrl(
    template
      .replace(/%7Bz%7D|\{z\}/gi, String(z))
      .replace(/%7Bx%7D|\{x\}/gi, String(x))
      .replace(/%7By%7D|\{y\}/gi, String(y))
  );
}

/**
 * Builds a bounded download plan from the provider's current style and TileJSON.
 * The provider's versioned vector-tile URL is resolved at download time.
 */
export async function buildOfflineAreaPlan(
  bounds: { north: number; south: number; east: number; west: number },
  currentZoom: number,
  signal?: AbortSignal
): Promise<OfflineAreaPlan> {
  const style = await fetchMapJson<MapStyle>(MAP_STYLE_URL, signal);
  const urls = new Set<string>([resolveAssetUrl(MAP_STYLE_URL)]);
  const baseZoom = Math.max(0, Math.min(14, Math.round(currentZoom)));
  const zoomLevels = [baseZoom - 1, baseZoom, baseZoom + 1];
  const tileJsonDocuments: Array<{ source: StyleSource; tileJson: TileJson }> = [];

  for (const source of Object.values(style.sources ?? {})) {
    if (source.url) {
      const sourceUrl = resolveAssetUrl(source.url);
      urls.add(sourceUrl);
      tileJsonDocuments.push({
        source,
        tileJson: await fetchMapJson<TileJson>(sourceUrl, signal),
      });
    } else if (source.tiles?.length) {
      tileJsonDocuments.push({ source, tileJson: { tiles: source.tiles } });
    }
  }

  const maxTileUrls = MAP_OFFLINE_CONFIG.maxPrefetchTiles;
  for (const { source, tileJson } of tileJsonDocuments) {
    const templates = tileJson.tiles ?? [];
    if (!templates.length) continue;

    const minZoom = tileJson.minzoom ?? source.minzoom ?? 0;
    const maxZoom = tileJson.maxzoom ?? source.maxzoom ?? 14;
    const sourceZooms = Array.from(
      new Set(zoomLevels.map((zoom) => Math.max(minZoom, Math.min(maxZoom, zoom))))
    );

    for (const zoom of sourceZooms) {
      const maxIndex = Math.pow(2, zoom) - 1;
      const xMin = Math.max(0, Math.min(maxIndex, lonToTileX(bounds.west, zoom)));
      const xMax = Math.max(0, Math.min(maxIndex, lonToTileX(bounds.east, zoom)));
      const yMin = Math.max(0, Math.min(maxIndex, latToTileY(bounds.north, zoom)));
      const yMax = Math.max(0, Math.min(maxIndex, latToTileY(bounds.south, zoom)));

      for (let x = xMin; x <= xMax; x += 1) {
        for (let y = yMin; y <= yMax; y += 1) {
          urls.add(tileUrl(templates[0], zoom, x, y));
          if (urls.size > maxTileUrls + 200) break;
        }
        if (urls.size > maxTileUrls + 200) break;
      }
      if (urls.size > maxTileUrls + 200) break;
    }
    if (urls.size > maxTileUrls + 200) break;
  }

  if (style.sprite) {
    for (const suffix of ['.json', '.png', '@2x.json', '@2x.png']) {
      urls.add(resolveAssetUrl(`${style.sprite}${suffix}`));
    }
  }

  if (style.glyphs) {
    const fontStacks = new Set<string>();
    for (const layer of style.layers ?? []) {
      const font = layer.layout?.['text-font'];
      if (Array.isArray(font) && font.every((part) => typeof part === 'string')) {
        fontStacks.add(font.join(','));
      }
    }
    for (const fontStack of fontStacks) {
      for (const range of ['0-255', '256-511']) {
        urls.add(
          resolveAssetUrl(
            style.glyphs
              .replace('{fontstack}', encodeURIComponent(fontStack))
              .replace('{range}', range)
          )
        );
      }
    }
  }

  const result = Array.from(urls);
  return {
    urls: result,
    estimatedBytes: result.length * MAP_OFFLINE_CONFIG.estimatedTileBytes,
    exceedsLimit:
      result.length > MAP_OFFLINE_CONFIG.maxDownloadAssets ||
      result.filter(isMapTileUrl).length > maxTileUrls ||
      result.length * MAP_OFFLINE_CONFIG.estimatedTileBytes >
        MAP_OFFLINE_CONFIG.maxCacheBytes,
  };
}

export async function prefetchAreaTiles(
  urls: string[],
  onProgress: (completed: number, total: number) => void,
  signal?: AbortSignal
): Promise<{
  savedCount: number;
  savedBytes: number;
  cacheLimitReached: boolean;
  failedCount: number;
}> {
  if (typeof caches === 'undefined') {
    return { savedCount: 0, savedBytes: 0, cacheLimitReached: false, failedCount: urls.length };
  }

  const cache = await caches.open(MAP_OFFLINE_CONFIG.cacheName);
  const existingStats = await getSavedMapCacheStats();
  let runningCacheBytes = existingStats.totalBytes;
  let savedCount = 0;
  let savedBytes = 0;
  let reservedBytes = 0;
  let cacheLimitReached = false;
  let failedCount = 0;
  const total = urls.length;
  let completed = 0;

  onProgress(0, total);

  const BATCH_SIZE = 2;
  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    if (signal?.aborted) break;

    const batch = urls.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (url) => {
        if (signal?.aborted) return;
        let reservation = 0;
        try {
          const existing = await cache.match(url);
          if (existing) {
            savedCount += 1;
            return;
          }

          if (runningCacheBytes >= MAP_OFFLINE_CONFIG.maxCacheBytes) {
            cacheLimitReached = true;
            return;
          }

          const res = await fetch(url, { mode: 'cors', signal });
          if (!res.ok) {
            failedCount += 1;
            return;
          }

          const contentLength = Number(res.headers.get('content-length'));
          reservation =
            Number.isFinite(contentLength) && contentLength > 0
              ? contentLength
              : MAP_OFFLINE_CONFIG.estimatedTileBytes;
          if (
            runningCacheBytes + reservedBytes + reservation >
              MAP_OFFLINE_CONFIG.maxCacheBytes ||
            savedBytes + reservedBytes + reservation >
              MAP_OFFLINE_CONFIG.maxCacheBytes
          ) {
            cacheLimitReached = true;
            reservation = 0;
            await res.body?.cancel();
            return;
          }
          reservedBytes += reservation;

          const cloneForSize = res.clone();
          const blob = await cloneForSize.blob();
          const byteSize =
            blob.size > 0 ? blob.size : MAP_OFFLINE_CONFIG.estimatedTileBytes;
          reservedBytes -= reservation;
          reservation = 0;
          if (runningCacheBytes + byteSize > MAP_OFFLINE_CONFIG.maxCacheBytes ||
            savedBytes + byteSize > MAP_OFFLINE_CONFIG.maxCacheBytes) {
            cacheLimitReached = true;
            await res.body?.cancel();
            return;
          }

          await cache.put(url, res);
          const now = Date.now();
          await upsertTileMeta({
            url,
            size: byteSize,
            cachedAt: now,
            lastAccess: now,
          });

          runningCacheBytes += byteSize;
          savedBytes += byteSize;
          savedCount += 1;
        } catch {
          if (reservation > 0) reservedBytes -= reservation;
          failedCount += 1;
        } finally {
          completed += 1;
          onProgress(completed, total);
        }
      })
    );

    if (i + BATCH_SIZE < urls.length && !signal?.aborted) {
      await new Promise((r) => setTimeout(r, 60));
    }
  }

  await enforceTileCacheLimits();
  return { savedCount, savedBytes, cacheLimitReached, failedCount };
}
