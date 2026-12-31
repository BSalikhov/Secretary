// Regenerates the PNG icons from public/icon.svg. Needs Playwright.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const svg = readFileSync('public/icon.svg', 'utf8')
const browser = await chromium.launch()
for (const [name, size, zoom] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable', 512, 0.85], ['apple-touch-icon', 180, 1]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0;background:#16275f}svg{display:block;width:${size}px;scale:${zoom}}</style>${svg}`)
  await page.screenshot({ path: `public/${name}.png` })
}
await browser.close()
