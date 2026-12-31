/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [vue(), VitePWA({
    registerType: 'autoUpdate',
    // Registers without reloading open pages: a new version starts at the next launch.
    injectRegister: 'script',
    includeAssets: ['apple-touch-icon.png', 'icon.svg'],
    manifest: {
      name: 'Secretary', short_name: 'Secretary', description: 'Plan your days, weeks, months and years.',
      theme_color: '#16275f', background_color: '#16275f', display: 'standalone', start_url: '/',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'], navigateFallbackDenylist: [/^\/api\//] },
  })],
  server: { proxy: { '/api': 'http://localhost:8787' } },
  test: { include: ['test/**/*.test.ts'], setupFiles: 'test/setup.ts' },
})
