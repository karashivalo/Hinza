export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const MAP_ASSET_PREFIX = '/map-assets/';

export const MAP_DEFAULTS = {
  countryCenter: { lat: -1.94, lng: 29.87 },
  countryZoom: 8,
  districtZoom: 11,
  minZoom: 6,
  maxZoom: 18,
  appAttributionPrefix: 'Imvura Map',
};

export const MAP_OFFLINE_CONFIG = {
  cacheName: 'imvura-map-tiles-v1',
  metaDbName: 'imvura_map_tiles_meta',
  /** Maximum offline map tile cache size in bytes (~50 MB). Editable here. */
  maxCacheBytes: 50 * 1024 * 1024,
  /** Number of days to keep cached map tiles before automatic cleanup. Editable here. */
  maxAgeDays: 30,
  /** Stay below OpenFreeMap's 3,000-request limit, reserving room for style assets. */
  maxPrefetchTiles: 2800,
  maxDownloadAssets: 3000,
  /** Approximate vector tile size for download estimates; actual bytes are measured. */
  estimatedTileBytes: 18 * 1024,
  /** Same-origin proxy path so the server can identify this app to OpenFreeMap. */
  assetPrefix: MAP_ASSET_PREFIX,
};
