// Screenshots the running app at phone and laptop widths and reports problems.
// Usage: node scripts/shots.mjs [url]   (the dev server must be running)
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const url = process.argv[2] ?? 'http://localhost:5173'
const widths = { phone: { width: 390, height: 844 }, laptop: { width: 1280, height: 800 } }

mkdirSync('.shots', { recursive: true })
const browser = await chromium.launch()
let problems = 0

for (const [name, viewport] of Object.entries(widths)) {
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)

  const overflow = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const wide = document.documentElement.scrollWidth > vw
    const cut = [...document.querySelectorAll('body *')]
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && (r.right > vw + 1 || r.left < -1)
      })
      .map((el) => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : ''))
    return { wide, cut }
  })

  const file = `.shots/${name}.png`
  await page.screenshot({ path: file, fullPage: true })
  console.log(`${name} (${viewport.width}px): ${file}`)
  if (errors.length) console.log('  console errors:', errors)
  if (overflow.wide || overflow.cut.length) console.log('  cut off:', overflow.cut)
  problems += errors.length + overflow.cut.length + (overflow.wide ? 1 : 0)
  await page.close()
}

await browser.close()
console.log(problems ? `${problems} problem(s) found` : 'No problems found')
process.exit(problems ? 1 : 0)
