// Shows all 80 templates and 150 components twice, as designed and as the generated component, and
// compares the pictures. Time and random numbers are fixed. Needs Playwright, see browser.mjs.
//   npm run test:library [-- id id]        OUT=<dir> keeps the pictures of the differences
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { COMPONENTS, TEMPLATES } from '../../generator/catalog/library.js'
import { themeOf } from '../../generator/catalog/themes.js'
import { renderItem } from '../../generator/core/generate.js'

const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT) : 'playwright')
const source = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const block = (id) => source.split(`id="${id}">`)[1].split('</script>')[0]
const all = { ...TEMPLATES, ...COMPONENTS }
const only = process.argv.slice(2)
const items = Object.values(all).filter((x) => !only.length || only.includes(x.id))
// The preview pages of the site and its themes name slightly different colours.
const COLORS = Object.entries(themeOf('dark').colors).map(([name, value]) => `--${name}: ${value};`).join(' ')
const original = (v) => `<!doctype html><html lang="vi" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
${block('preview-utilities')}\n${block('preview-base')}\n:root[data-theme] { ${COLORS} }\n${v.css}</style></head><body>
${v.html}
<script>
${v.js.replace(/<\/script/gi, '<\\/script')}
</script></body></html>`

const browser = await chromium.launch({ channel: process.env.CHANNEL })
const OUT = process.env.OUT
if (OUT) mkdirSync(OUT, { recursive: true })
// Differences that are meant to be there. Their scripts still have to run without errors.
const EXPECTED = new Set([
  'feature-stepper', // goes to its next step when an animation ends, and taking a picture ends animations
  'weight-wave', // its letters follow the width of the place it is shown in, not of the window
])
const failures = []
async function shot(context, item, kind) {
  const page = await context.newPage()
  const problems = []
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(String(e)))
  await page.addInitScript(() => {
    let seed = 7
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  })
  await page.clock.install({ time: new Date('2026-01-05T09:41:00') })
  await page.clock.pauseAt(new Date('2026-01-05T09:41:01'))
  await page.goto(`http://library.test/${kind}/${item.id}`)
  // The clock stands still from here on, so both pages see the same number of frames.
  await page.waitForTimeout(160)
  await page.clock.runFor(1200)
  await page.waitForTimeout(30)
  const picture = await page.screenshot({ animations: 'disabled', caret: 'hide' })
  if (kind === 'component' && item.js && !(await page.evaluate((id) => id in KhoaForge, item.id))) problems.push('no script')
  await page.close()
  return { picture, problems }
}
async function compare(page, a, b) {
  return page.evaluate(async (urls) => {
    const pixels = await Promise.all(urls.map(async (url) => {
      const image = await createImageBitmap(await (await fetch(url)).blob())
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
      context.drawImage(image, 0, 0)
      return context.getImageData(0, 0, image.width, image.height).data
    }))
    let different = 0
    for (let i = 0; i < pixels[0].length; i += 4)
      if (Math.abs(pixels[0][i] - pixels[1][i]) + Math.abs(pixels[0][i + 1] - pixels[1][i + 1]) + Math.abs(pixels[0][i + 2] - pixels[1][i + 2]) > 48) different++
    return (different * 400) / pixels[0].length
  }, [a, b].map((x) => 'data:image/png;base64,' + x.toString('base64')))
}
const queue = [...items]
await Promise.all(Array.from({ length: Math.min(8, queue.length) }, async () => {
  const context = await browser.newContext({ viewport: { width: 1000, height: 700 } })
  await context.route('http://library.test/**', async (route) => {
    const [, kind, id] = new URL(route.request().url()).pathname.split('/')
    if (!all[id]) return route.fulfill({ status: 204 })
    route.fulfill({ contentType: 'text/html', body: kind === 'original' ? original(all[id]) : await renderItem(all[id], 'dark') })
  })
  const judge = await context.newPage()
  while (queue.length) {
    const item = queue.shift()
    try {
      const [a, b] = [await shot(context, item, 'original'), await shot(context, item, 'component')]
      const difference = a.picture.equals(b.picture) ? 0 : await compare(judge, a.picture, b.picture)
      const news = b.problems.filter((x) => !a.problems.includes(x))
      if ((difference > 0.3 && !EXPECTED.has(item.id)) || news.length) {
        failures.push(item.id)
        console.log(`FAIL ${item.id}: ${difference.toFixed(2)}% differs ${news.join(' | ').slice(0, 300)}`)
        if (OUT) [a, b].forEach((x, i) => writeFileSync(join(OUT, `${item.id}-${i ? 'component' : 'original'}.png`), x.picture))
      }
    } catch (error) {
      failures.push(item.id)
      console.log(`FAIL ${item.id}: ${error.message.slice(0, 300)}`)
    }
  }
  await context.close()
}))
await browser.close()
console.log(`${items.length - failures.length} of ${items.length} items look as designed`)
process.exitCode = failures.length ? 1 : 0
