// Opens the projects that test-generated.mjs built (with --dir) in a browser. Needs Playwright.
//   node scripts/check-built.mjs <dir> [id id]
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { configOf, MATRIX } from './matrix.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT) : 'playwright')
const base = resolve(process.argv[2])
const wanted = process.argv.slice(3)
const ids = readdirSync(base).filter((id) => MATRIX[id] && (!wanted.length || wanted.includes(id)))
const browser = await chromium.launch({ channel: process.env.CHANNEL })
let failed = 0

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.woff2': 'font/woff2' }
// The way the generated nginx.conf serves files. Pages without a file of their own get `fallback`.
function serve(dir, port, fallback) {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    const file = [path, path + '.html', path + '/index.html', fallback].filter(Boolean).map((p) => join(dir, p)).find((f) => existsSync(f) && statSync(f).isFile())
    if (!file) return response.writeHead(404).end()
    response.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(readFileSync(file))
  }).listen(port)
  return () => server.close()
}
function run(command, args, cwd, env) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: 'ignore' })
  // On Windows, java and other launchers start a second process, which kill() leaves behind.
  return () => (process.platform === 'win32' ? spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)]) : child.kill())
}
const START = {
  nextjs: (dir, port) => run(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], dir),
  nuxt: (dir, port) => run(process.execPath, ['.output/server/index.mjs'], dir, { PORT: port }),
  vaadin: (dir, port) => run('java', ['-jar', join('target', readdirSync(join(dir, 'target')).find((f) => f.endsWith('.jar')))], dir, { PORT: port }),
  angular: (dir, port) => serve(join(dir, 'dist/browser'), port, 'index.html'),
  sveltekit: (dir, port) => serve(join(dir, 'build'), port),
  astro: (dir, port) => serve(join(dir, 'dist'), port),
  blazor: (dir, port) => serve(join(dir, 'publish/wwwroot'), port, 'index.html'),
  'flutter-web': (dir, port) => serve(join(dir, 'build/web'), port),
}
const vite = (dir, port) => serve(join(dir, 'dist'), port, 'index.html')

async function check(id, port) {
  const config = configOf(id)
  const { framework, templateId } = config
  const flutter = framework === 'flutter-web'
  const problems = []
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const url = `http://localhost:${port}/`
  const stop = (START[framework] || vite)(join(base, id), port)
  try {
    for (let i = 0; i < 200 && !(await fetch(url).catch(() => 0)); i++) await new Promise((r) => setTimeout(r, 150))
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && problems.push(m.text()))
    page.on('pageerror', (e) => problems.push(String(e)))
    page.on('requestfailed', (r) => !r.failure().errorText.includes('ABORTED') && problems.push('failed ' + r.url()))
    await page.goto(url)
    // Flutter shows each library item in a frame of its own.
    const view = flutter ? page.frameLocator('iframe').first() : page
    await view.locator('.kf-' + templateId).waitFor()
    assert.equal(await view.locator('.kf-' + templateId).count(), 1)
    const theme = () => view.locator('html').getAttribute('data-theme')
    if (config.themeIds.length > 1 && !flutter) {
      const select = page.locator('.theme-switcher select')
      await page.waitForFunction((value) => document.querySelector('.theme-switcher select')?.value === value, config.defaultThemeId)
      const color = () => page.locator('.theme-switcher').evaluate((e) => getComputedStyle(e).color + getComputedStyle(document.body).backgroundColor)
      const before = await color()
      await select.selectOption('light' === config.defaultThemeId ? 'dark' : 'light')
      await page.waitForFunction((value) => document.documentElement.dataset.theme !== value, config.defaultThemeId)
      const chosen = await theme()
      const after = await color()
      assert.notEqual(before, after)
      // The first painted frame already has to show the stored theme.
      await context.addInitScript(() => requestAnimationFrame(() => (window.first = document.documentElement.dataset.theme)))
      await page.reload()
      await select.waitFor()
      assert.equal(await page.waitForFunction(() => window.first).then((h) => h.jsonValue()), chosen)
      await page.waitForFunction((value) => document.querySelector('.theme-switcher select').value === value, chosen)
      assert.equal(await color(), after)
    }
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
        await page.locator('.kf-' + config.selectedComponents.at(-1)).waitFor({ state: 'attached' })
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
        const home = page.getByText('Back to the page')
        await home.scrollIntoViewIfNeeded()
        await home.click()
        await page.locator('.kf-' + templateId).waitFor()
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
    console.log(`FAIL ${id}\n${error.stack.slice(0, 700)}\n${[...new Set(problems)].join('\n').slice(0, 1200)}`)
  }
  await context.close()
  stop()
}
const queue = ids.map((id, i) => [id, String(4310 + i)])
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) await check(...queue.shift())
}))
await browser.close()
process.exitCode = failed ? 1 : 0
