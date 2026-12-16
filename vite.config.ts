import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {MAP_OFFLINE_CONFIG} from './src/data/mapConfig.ts';

const TILE_SW_CONFIG_SCRIPT = `self.__IMVURA_MAP_CONFIG__ = ${JSON.stringify({
  cacheName: MAP_OFFLINE_CONFIG.cacheName,
  metaDbName: MAP_OFFLINE_CONFIG.metaDbName,
  maxCacheBytes: MAP_OFFLINE_CONFIG.maxCacheBytes,
  maxAgeDays: MAP_OFFLINE_CONFIG.maxAgeDays,
  assetPrefix: MAP_OFFLINE_CONFIG.assetPrefix,
})};\n`;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'imvura-sw-tile-config',
        configureServer(server) {
          server.middlewares.use('/sw-tiles-config.js', (_req, res) => {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.end(TILE_SW_CONFIG_SCRIPT);
          });
        },
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'sw-tiles-config.js',
            source: TILE_SW_CONFIG_SCRIPT,
          });
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'sw-tiles.js',
        ],
        manifest: {
          id: '/',
          name: 'Hyperlocal Rain Map',
          short_name: 'Imvura Map',
          description: 'Personal rainfall map and farming advice for Rwanda.',
          theme_color: '#0B5C8E',
          background_color: '#F6FAF8',
          display: 'standalone',
          scope: '/',
          start_url: '/',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          importScripts: ['/sw-tiles-config.js', '/sw-tiles.js'],
          globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,woff2}'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
