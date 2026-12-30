// Opens the projects that test-generated.ts built (with --dir) in a browser. Uses Playwright (npx playwright install chromium),
// or an installed Google Chrome with CHANNEL=chrome.
//   node scripts/check-built.ts <dir> [id id]
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { FrameworkId, Page as SitePage } from '../src/generator/types.ts'
import { configOf, MATRIX } from './matrix.ts'
import { TYPES } from './serve.ts'

const base = resolve(process.argv[2])
const wanted = process.argv.slice(3)
const ids = readdirSync(base).filter((id) => MATRIX[id] && (!wanted.length || wanted.includes(id)))
const browser = await chromium.launch({ channel: process.env.CHANNEL })
let failed = 0

// The way the generated nginx.conf serves files. Pages without a file of their own get `fallback`.
function serve(dir: string, port: string, fallback?: string) {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname)
    const file = [path, path + '.html', path + '/index.html', fallback ?? path].map((p) => join(dir, p)).find((f) => existsSync(f) && statSync(f).isFile())
    if (file) response.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(readFileSync(file))
    else response.writeHead(404).end()
  }).listen(port)
  return () => server.close()
}
function run(command: string, args: string[], cwd: string, env?: Record<string, string>) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: 'ignore' })
  // On Windows, java and other launchers start a second process, which kill() leaves behind.
  return () => (process.platform === 'win32' ? spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)]) : child.kill())
}
type Start = (dir: string, port: string) => () => void
const START: Partial<Record<FrameworkId, Start>> = {
  nextjs: (dir, port) => run(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], dir),
  nuxt: (dir, port) => run(process.execPath, ['.output/server/index.mjs'], dir, { PORT: port }),
  vaadin: (dir, port) => run('java', ['-jar', join('target', readdirSync(join(dir, 'target')).find((f) => f.endsWith('.jar'))!)], dir, { PORT: port }),
  angular: (dir, port) => serve(join(dir, 'dist/browser'), port, 'index.html'),
  sveltekit: (dir, port) => serve(join(dir, 'build'), port),
  astro: (dir, port) => serve(join(dir, 'dist'), port),
  blazor: (dir, port) => serve(join(dir, 'publish/wwwroot'), port, 'index.html'),
  'flutter-web': (dir, port) => serve(join(dir, 'build/web'), port),
  html: (dir, port) => serve(dir, port),
}
const vite: Start = (dir, port) => serve(join(dir, 'dist'), port, 'index.html')

// The edits of the "site" projects: texts in two languages, links and a picture.
async function checkContent(page: Page, url: string, lingual: boolean) {
  const cloud = page.locator('.kf-aurora-mesh')
  await page.goto(url)
  await cloud.getByText(`Cực "quang" & 's {x} $y`).waitFor()
  assert.equal(await page.locator('meta[name=description]').getAttribute('content'), 'Trang đầu của "cửa hàng"')
  assert.equal(await page.locator('meta[property="og:image"]').count(), 1)
  const icon = await page.locator('link[rel=icon]').first().evaluate((link: HTMLLinkElement) => link.href)
  assert((await page.request.get(icon)).ok(), icon)
  for (const file of ['robots.txt', 'sitemap.xml']) assert((await page.request.get(url + file)).ok(), file)
  if (lingual) {
    const other = page.locator('.language-switcher')
    const [select, button] = [other.locator('select'), other.locator('button')]
    if (await select.count()) await select.selectOption('en')
    else if (await button.count()) await button.last().click()
    else await other.click()
    await cloud.getByText('Northern lights').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    await page.locator('.site-nav').getByRole('link', { name: 'Pricing', exact: true }).waitFor()
    // The choice stays, also on the next visit.
    await page.reload()
    await cloud.getByText('Northern lights').waitFor()
    await page.evaluate(() => localStorage.clear())
    await page.goto(url)
    await cloud.getByText(`Cực "quang"`).waitFor()
  }
  // A link inside a component, on something that is no button.
  await cloud.locator('[data-to]').first().click()
  await page.locator('.kf-plan-comparison').waitFor()
  await page.goto(url + 'blog')
  const picture = page.getByRole('img', { name: 'Một trang "giấy"' })
  await picture.waitFor({ state: 'attached' })
  const address = await picture.evaluate((element) => /url\("([^"]+)"\)/.exec(getComputedStyle(element).backgroundImage)?.[1])
  assert(address && (address.startsWith('data:') || (await page.request.get(address)).ok()), 'picture ' + address)
}

async function check(id: string, port: string) {
  const config = configOf(id)
  const { framework, pages } = config
  const [home] = pages
  const mark = (page: SitePage) => '.kf-' + (page.templateId || page.blocks[0])
  const flutter = framework === 'flutter-web'
  const problems: string[] = []
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const url = `http://localhost:${port}/`
  const stop = (START[framework] ?? vite)(join(base, id), port)
  try {
    for (let i = 0; i < 200 && !(await fetch(url).catch(() => 0)); i++) await new Promise((r) => setTimeout(r, 150))
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && problems.push(m.text()))
    page.on('pageerror', (e) => problems.push(String(e)))
    page.on('requestfailed', (r) => !r.failure()?.errorText.includes('ABORTED') && problems.push('failed ' + r.url()))
    await page.goto(url)
    // Flutter shows each library item in a frame of its own.
    const view = flutter ? page.frameLocator('iframe').first() : page
    await view.locator(mark(home)).waitFor()
    assert.equal(await view.locator(mark(home)).count(), 1)
    const theme = () => view.locator('html').getAttribute('data-theme')
    if (config.themeIds.length > 1 && !flutter) {
      const select = page.locator('.theme-switcher select')
      await page.waitForFunction((value) => document.querySelector<HTMLSelectElement>('.theme-switcher select')?.value === value, config.defaultThemeId)
      const color = () => page.locator('.theme-switcher').evaluate((e) => getComputedStyle(e).color + getComputedStyle(document.body).backgroundColor)
      const before = await color()
      await select.selectOption(config.defaultThemeId === 'light' || !config.themeIds.includes('light') ? 'dark' : 'light')
      await page.waitForFunction((value) => document.documentElement.dataset.theme !== value, config.defaultThemeId)
      const chosen = await theme()
      const after = await color()
      assert.notEqual(before, after)
      // The first painted frame already has to show the stored theme.
      await context.addInitScript(() => requestAnimationFrame(() => ((window as { first?: string }).first = document.documentElement.dataset.theme)))
      await page.reload()
      await select.waitFor()
      assert.equal(await page.waitForFunction(() => (window as { first?: string }).first).then((h) => h.jsonValue()), chosen)
      await page.waitForFunction((value) => document.querySelector<HTMLSelectElement>('.theme-switcher select')?.value === value, chosen)
      assert.equal(await color(), after)
    }
    if (pages.length > 1 && !flutter) {
      const menu = page.locator('.site-nav')
      assert((await menu.boundingBox())!.height < 60, 'the menu is one row')
      for (const next of [...pages.slice(1), home]) {
        await menu.getByRole('link', { name: next.name, exact: true }).click()
        await page.locator(mark(next)).waitFor({ state: 'attached' })
        await page.waitForFunction((title) => document.title === title, next.path ? `${next.name} · ${config.name}` : config.name)
        await menu.locator('[aria-current=page]').getByText(next.name, { exact: true }).first().waitFor()
        assert.equal(await menu.locator('[aria-current]').count(), 1)
        assert.equal(await page.locator('.kf').count(), next.blocks.length || 1)
        // Every address also works when it is opened directly.
        await page.reload()
        await page.locator(mark(next)).waitFor({ state: 'attached' })
        await menu.locator('[aria-current=page]').getByText(next.name, { exact: true }).first().waitFor()
        if (next.blocks.length) {
          const boxes = await page.locator('.kf').evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map((b) => [b.top, b.bottom, b.width]))
          assert(boxes.every(([top, bottom, width], i) => bottom - top > 40 && width > 600 && (!i || top >= boxes[i - 1][1] - 1)), JSON.stringify(boxes))
        }
      }
      if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, id + '.png'), fullPage: true })
    }
    if (config.edits && Object.keys(config.edits).length && !flutter) await checkContent(page, url, config.siteLanguages.length > 1)
    if (config.selectedComponents.length) {
      await page.goto(url + (flutter ? '#/library' : 'library'))
      if (flutter) {
        await page.reload()
        // Flutter draws icons, badges and texts on a canvas, so only the frames can be read.
        await page.mouse.move(600, 500)
        for (let i = 0; i < 60 && !(await page.locator('iframe').count()); i++) {
          await page.mouse.wheel(0, 1500)
          await page.waitForTimeout(120)
        }
        await page.frameLocator('iframe').first().locator('.kf').waitFor()
      } else {
        await page.locator('.kf-' + config.selectedComponents.at(-1)!).waitFor({ state: 'attached' })
        assert.equal(await page.locator('.kf-component').count(), config.selectedComponents.length)
        assert.equal(await page.locator('.icon-grid svg').count(), config.selectedIcons.length)
        assert.equal(await page.locator('.badge-row .badge').count(), config.selectedBadges.length)
        if (config.badgeOptions.custom) await page.getByText(config.badgeOptions.custom.text, { exact: true }).waitFor()
        // Every script runs once its component is near the screen.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 700) {
            scrollTo({ top: y, behavior: 'instant' })
            await new Promise((r) => setTimeout(r, 60))
          }
        })
        // An empty toggle or list would mean that a script did not start.
        assert((await page.locator('.kf-holo-card').innerText()).includes('Kitsune'))
        const back = page.getByText('Back to the page')
        await back.scrollIntoViewIfNeeded()
        await back.click()
        await page.locator(mark(home)).waitFor()
      }
    }
    if (existsSync(join(base, id, 'src/examples'))) {
      await page.goto(url + 'examples')
      await page.getByRole('heading', { level: 1, name: 'Examples' }).waitFor()
      if (config.deps.some((d) => ['axios', 'tanstack-query'].includes(d))) await page.getByText('Read the README').waitFor()
      const plus = page.getByRole('button', { name: 'Increase' })
      if (await plus.count()) {
        await plus.click()
        assert.equal(await page.locator('output').textContent(), '1')
      }
    }
    assert.deepEqual([...new Set(problems)], [])
    console.log('ok   ' + id)
  } catch (error) {
    failed++
    console.log(`FAIL ${id}\n${String((error as Error).stack).slice(0, 700)}\n${[...new Set(problems)].join('\n').slice(0, 1200)}`)
  }
  await context.close()
  stop()
}
const queue = ids.map((id, i) => [id, String(4310 + i)] as const)
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) await check(...next)
}))
await browser.close()
process.exitCode = failed ? 1 : 0
