// Drives the real Generator page in Chromium. Needs Playwright, which the repository does not
// install by default:
//   npm install --no-save playwright && npx playwright install chromium
//   npm run test:browser            (CHANNEL=chrome uses an installed Google Chrome)
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT) : 'playwright')
const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
// Served below a folder, like GitHub Pages does.
const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://x')
  try {
    if (!pathname.startsWith('/KhoaForge/')) throw Error()
    const path = normalize(decodeURIComponent(pathname.slice(11)) || 'index.html')
    response.writeHead(200, { 'content-type': TYPES[extname(path)] || 'text/plain' }).end(await readFile(join(ROOT, path)))
  } catch {
    response.writeHead(404).end()
  }
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const URL_ = `http://127.0.0.1:${server.address().port}/KhoaForge/`
const downloads = mkdtempSync(join(tmpdir(), 'khoaforge-ui-'))
const browser = await chromium.launch({ channel: process.env.CHANNEL })
const tests = []
const results = []

async function open(problems, options = {}, hash = '#/generator') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN', ...options })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(URL_).origin })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(String(e.stack)))
  // Leaving a page cancels what it was still loading.
  page.on('requestfailed', (r) => r.failure().errorText !== 'net::ERR_ABORTED' && problems.push(`failed ${r.url()} ${r.failure().errorText}`))
  page.on('response', (r) => r.status() >= 400 && problems.push(r.status() + ' ' + r.url()))
  await page.goto(URL_ + hash)
  if (hash.startsWith('#/generator')) await page.waitForSelector('#g-bar [data-g=zip]')
  return page
}
const test = (name, run) => tests.push([name, run])
async function execute([name, run]) {
  const problems = []
  const pages = []
  try {
    await run(async (...args) => {
      const page = await open(problems, ...args)
      pages.push(page)
      return page
    })
    assert.deepEqual(problems, [], 'console or network problems')
    results.push(true)
    console.log('ok   ' + name)
  } catch (error) {
    results.push(false)
    console.log('FAIL ' + name + '\n' + String(error.stack).slice(0, 1500))
    await pages.at(-1)?.screenshot({ path: join(tmpdir(), 'khoaforge-ui-failure.png') }).catch(() => {})
  }
  for (const page of pages) await page.context().close()
}
const pick = async (page, name, value) => {
  const input = page.locator(`[name="${name}"][value="${value}"]`)
  await input.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await input.check({ force: true })
}
const ready = (page) => page.waitForFunction(() => /\d/.test(document.querySelector('#g-bar [role=status]').textContent))
// Settles after the 200 ms delay between a change and the new files.
const settle = async (page) => {
  await page.waitForTimeout(350)
  await ready(page)
}
async function archive(page, button) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click(button)])
  const path = join(downloads, Math.random().toString(36).slice(2) + download.suggestedFilename())
  await download.saveAs(path)
  return { name: download.suggestedFilename(), path }
}
const python = ['python3', 'python'].find((name) => spawnSync(name, ['--version']).status === 0)
function unzip(path) {
  const code = 'import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode() for n in z.namelist()}))'
  const run = spawnSync(python, ['-I', '-c', code, path], { encoding: 'utf8', maxBuffer: 1e8 })
  assert.equal(run.status, 0, run.stderr)
  return JSON.parse(run.stdout)
}
const shown = (page) => page.frameLocator('.g-stage iframe').last()

test('navigation, title, back and forward', async (page_) => {
  const page = await page_({}, '#/icons')
  await page.click('nav.wide a[href="#/generator"]')
  await page.waitForSelector('#g-bar [data-g=zip]')
  assert.equal(await page.title(), 'KhoaForge Generator – Project Starter Generator')
  assert.equal(await page.getAttribute('nav.wide a[href="#/generator"]', 'aria-current'), 'page')
  assert.equal(await page.locator('main h1').count(), 1)
  await page.goBack()
  await page.waitForFunction(() => document.title.startsWith('Icons'))
  assert.equal(await page.locator('.g-bar').count(), 0)
  await page.goForward()
  await page.waitForSelector('#g-bar [data-g=zip]')
})

test('the page for search engines opens the Generator, and a visited site works offline', async (page_) => {
  const page = await page_()
  assert((await page.getAttribute('meta[name=description]', 'content')).startsWith('Generate customized'))
  await page.goto(URL_ + 'generator.html?framework=vue-vite&name=from-search')
  await page.waitForSelector('#g-bar [data-g=zip]')
  assert.equal(await page.inputValue('[name=name]'), 'from-search')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto(URL_ + '#/')
  await page.context().setOffline(true)
  // A framework that was not opened before: its files come from the offline copy.
  await page.goto(URL_ + '#/generator?framework=astro')
  await page.reload()
  await page.waitForSelector('#g-bar [data-g=zip]')
  await settle(page)
  assert.equal(await page.locator('#g-bar .g-bad').count(), 0)
  await page.click('#g-tab-source')
  await page.waitForSelector('#g-file code')
})

test('name, framework, language, source, copy and ZIP', async (page_) => {
  const page = await page_()
  await page.fill('[name=name]', 'Dự Án Đẹp')
  await page.click('[data-g=slug]')
  assert.equal(await page.inputValue('[name=name]'), 'du-an-dep')
  await pick(page, 'framework', 'vue-vite')
  await pick(page, 'language', 'javascript')
  await settle(page)
  await page.click('#g-tab-source')
  await page.click('[data-id="src/templates/saas-landing/SaasLanding.vue"]')
  assert.equal(await page.getAttribute('[data-id="src/templates"]', 'aria-expanded'), 'true')
  await page.click('[data-g=copy-file]')
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(copied, /^<script setup>/)
  // The folder stays open and the file stays selected after another change.
  await page.fill('main [name=description]', 'Mô tả <img src=x onerror=alert(1)>')
  await settle(page)
  assert.equal(await page.getAttribute('[data-id="src/templates/saas-landing/SaasLanding.vue"]', 'aria-current'), 'true')
  await page.click('[data-g=folder][data-id="src/config"]')
  await page.click('[data-id="src/config/project.js"]')
  assert.match(await page.textContent('#g-file code >> nth=1'), /onerror/)
  assert.equal(await page.locator('#g-file img').count(), 0)
  const file = await archive(page, '[data-g=zip]')
  assert.equal(file.name, 'du-an-dep.zip')
  if (python) {
    const files = unzip(file.path)
    assert(Object.keys(files).every((path) => path.startsWith('du-an-dep/')))
    assert.equal(files['du-an-dep/src/templates/saas-landing/SaasLanding.vue'].replace(/\r/g, ''), copied.replace(/\r/g, ''))
    const listed = Number((await page.textContent('#g-bar [role=status]')).match(/\d+/)[0])
    assert.equal(Object.keys(files).length, listed)
  }
})

test('typing Vietnamese keeps the field and the cursor', async (page_) => {
  const page = await page_()
  await page.click('main [name=description]')
  await page.keyboard.press('Control+A')
  await page.keyboard.type('Ứng dụng của tôi', { delay: 15 })
  assert.equal(await page.inputValue('main [name=description]'), 'Ứng dụng của tôi')
})

test('one of 80 templates, with search and a preview dialog', async (page_) => {
  const page = await page_()
  assert.equal(await page.locator('[name=templateId]').count(), 80)
  await pick(page, 'templateId', 'field-notes')
  await pick(page, 'templateId', 'atlas-admin')
  assert.equal(await page.locator('[name=templateId]:checked').count(), 1)
  await shown(page).locator('.kf-atlas-admin').waitFor()
  await page.fill('[name="find.template"]', 'margin docs')
  await page.click('#g-list-template [data-g=look][data-id=margin-docs]')
  await page.frameLocator('#modal iframe').locator('.kf-margin-docs').waitFor()
  await page.click('[data-g=use]')
  assert.equal(await page.locator('[name=templateId]:checked').inputValue(), 'margin-docs')
  await page.waitForSelector('[data-thumb=margin-docs] iframe')
  await page.fill('[name="find.template"]', 'zzzz')
  await page.waitForSelector('#g-list-template .g-none')
})

test('components: search, select all, clear, library page and ZIP', async (page_) => {
  const page = await page_()
  const count = () => page.textContent('#g-bulk-component [role=status]')
  assert.equal(await page.locator('[name=selectedComponents]').count(), 150)
  assert(await page.isHidden('[name=page][value=library]'))
  await page.selectOption('[name="group.component"]', 'Pricing')
  const found = await page.locator('[name=selectedComponents]').count()
  assert(found > 1 && found < 20)
  await page.click('[data-g=all][data-id=component]')
  assert.match(await count(), new RegExp(`${found} trên 150`))
  await page.selectOption('[name="group.component"]', '')
  assert.equal(await page.locator('[name=selectedComponents]:checked').count(), found)
  await page.check('[name="only.component"]')
  assert.equal(await page.locator('[name=selectedComponents]').count(), found)
  await page.uncheck('[name="only.component"]')
  await pick(page, 'selectedComponents', 'holo-card')
  await pick(page, 'page', 'library')
  await shown(page).locator('.kf-holo-card').waitFor()
  await page.click('[data-g=all][data-id=component]')
  assert.match(await count(), /150 trên 150/)
  await settle(page)
  const file = await archive(page, '[data-g=zip]')
  if (python) assert.equal(Object.keys(unzip(file.path)).filter((x) => /src\/components\/(?!ui\/)[^/]+\/[^/]+\.tsx$/.test(x)).length, 150)
  await page.click('[data-g=none][data-id=component]')
  assert.match(await count(), /0 trên 150/)
  assert.equal(await page.locator('[name=selectedComponents]:checked').count(), 0)
})

test('themes: select all, switcher, preview without reload and default', async (page_) => {
  const page = await page_()
  await shown(page).locator('.kf-saas-landing').waitFor()
  assert.equal(await shown(page).locator('.theme-switcher').count(), 0)
  await pick(page, 'themeIds', 'light')
  await pick(page, 'themeIds', 'rose')
  await shown(page).locator('.theme-switcher').waitFor()
  await page.waitForTimeout(500)
  await page.evaluate(() => (document.querySelector('.g-stage iframe').dataset.mark = '1'))
  await page.click('.g-theme [data-g=look-theme][data-id=ocean]')
  await shown(page).locator('html[data-theme=ocean]').waitFor()
  await page.waitForTimeout(400)
  assert.equal(await page.locator('.g-stage iframe[data-mark]').count(), 1, 'the frame was not reloaded')
  assert.match(await page.textContent('#g-preview-bar'), /Ocean/)
  await page.click('[data-g=default-theme][data-id=rose]')
  // The switcher inside the preview updates the page outside.
  await shown(page).locator('.theme-switcher').waitFor()
  await page.waitForTimeout(600)
  await shown(page).locator('.theme-switcher select').selectOption('light')
  await page.waitForFunction(() => /Light/.test(document.querySelector('#g-preview-bar [role=status]').textContent))
  await page.click('[data-g=all][data-id=theme]')
  assert.equal(await page.locator('[name=themeIds]:checked').count(), 30)
  await page.click('[data-g=none][data-id=theme]')
  assert.equal(await page.locator('[name=themeIds]:checked').inputValue(), 'rose')
  await page.click('.g-theme label:has([value=rose])')
  assert.equal(await page.locator('[name=themeIds]:checked').count(), 1, 'the last theme stays')
  await pick(page, 'templateId', 'zen-ryokan')
  assert.match(await page.textContent('#g-theme'), /bảng màu riêng/)
})

test('icons: search, select all, clear, single SVG, ZIP and project', async (page_) => {
  const page = await page_()
  assert.equal(await page.locator('#g-icon-grid [data-id]').count(), 500)
  assert(await page.isDisabled('[data-g=get-icons]'))
  await page.fill('[name=iconQuery]', 'zzzz')
  assert.equal(await page.locator('#g-icon-grid [data-id]').count(), 0)
  await page.fill('[name=iconQuery]', 'home')
  await page.click('#g-icon-grid [data-id=home]')
  const single = await archive(page, '[data-g=get-icons]')
  assert.equal(single.name, 'home.svg')
  assert.match(readFileSync(single.path, 'utf8'), /^<svg /)
  await page.fill('[name=iconQuery]', 'arrow')
  const found = await page.locator('#g-icon-grid [data-id]').count()
  await page.click('[data-g=all][data-id=icon]')
  const several = await archive(page, '[data-g=get-icons]')
  if (python) assert.equal(Object.keys(unzip(several.path)).filter((x) => x.endsWith('.svg')).length, found + 1)
  await page.fill('[name=iconQuery]', '')
  await page.click('[data-g=all][data-id=icon]')
  assert.match(await page.textContent('#g-bulk-icon'), /500 trên 500/)
  assert(await page.isDisabled('#g-bulk-icon [data-g=all]') === false)
  await page.click('[data-g=none][data-id=icon]')
  assert.equal(await page.locator('#g-icon-grid [aria-pressed=true]').count(), 0)
  await page.click('#g-icon-grid [data-id=home]')
  await settle(page)
  const project = await archive(page, '[data-g=zip]')
  if (python) {
    const files = unzip(project.path)
    const source = files['my-awesome-app/src/components/ui/icons.ts']
    assert(/home/.test(source) && !/search/.test(source))
  }
})

test('badges: options, select all, preview and ZIP', async (page_) => {
  const page = await page_()
  assert(await page.isDisabled('[data-g=get-badges]'))
  await pick(page, 'selectedBadges', 'success')
  await page.click('[name="badge.success.text"]')
  await page.keyboard.press('Control+A')
  await page.keyboard.type('Đã xong')
  assert.equal(await page.inputValue('[name="badge.success.text"]'), 'Đã xong')
  await pick(page, 'page', 'library')
  await shown(page).locator('.badge', { hasText: 'Đã xong' }).first().waitFor()
  await page.click('[data-g=all][data-id=badge]')
  assert.equal(await page.locator('[name=selectedBadges]:checked').count(), 12)
  const file = await archive(page, '[data-g=get-badges]')
  if (python) {
    const files = unzip(file.path)
    assert('my-awesome-app-badges/Badge.tsx' in files && files['my-awesome-app-badges/example.html'].includes('Đã xong'))
  }
  await page.click('[data-g=none][data-id=badge]')
  assert.equal(await page.locator('[name=selectedBadges]:checked').count(), 0)
})

test('all 12 frameworks, and the ones without npm hide what they do not use', async (page_) => {
  const page = await page_()
  assert.equal(await page.locator('[name=framework]').count(), 12)
  for (const id of ['angular', 'nuxt', 'sveltekit', 'astro', 'blazor', 'vaadin', 'flutter-web', 'html', 'nextjs', 'svelte-vite', 'vue-vite']) {
    await pick(page, 'framework', id)
    await settle(page)
    assert.equal(await page.locator('#g-bar .g-bad').count(), 0, id)
    const npm = !['blazor', 'vaadin', 'flutter-web', 'html'].includes(id)
    assert.equal((await page.locator('[name=packageManager]').count()) > 0, npm, id)
    await page.click('#g-tab-source')
    assert((await page.textContent('#g-file code >> nth=1')).length > 20, id)
  }
})

test('the confirm dialog: cancel, Escape, backdrop, keyboard and focus', async (page_) => {
  const page = await page_()
  const native = []
  page.on('dialog', (d) => (native.push(d.message()), d.dismiss()))
  await page.fill('[name=name]', 'keep-me')
  const open = async () => {
    await page.click('[data-g=reset]')
    await page.waitForSelector('#ask[open]')
  }
  const kept = async () => {
    await page.waitForSelector('#ask', { state: 'hidden' })
    assert.equal(await page.inputValue('[name=name]'), 'keep-me')
  }
  await open()
  assert.equal(await page.getAttribute('#ask', 'role'), 'alertdialog')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Hủy')
  await page.keyboard.press('Enter')
  await kept()
  assert.equal(await page.evaluate(() => document.activeElement.dataset.g), 'reset')
  await open()
  await page.keyboard.press('Escape')
  await kept()
  await open()
  await page.mouse.click(5, 5)
  await kept()
  await open()
  await page.click('#ask [value=yes]')
  await page.waitForFunction(() => document.querySelector('[name=name]').value === 'my-awesome-app')
  // The other places that ask use the same dialog.
  await page.goto(URL_ + '#/settings')
  await page.click('[data-do=restore]')
  await page.click('#ask [value=yes]')
  await page.waitForSelector('#ask', { state: 'hidden' })
  assert.deepEqual(native, [])
})

test('dependencies: search, keyboard, conflict, remove', async (page_) => {
  const page = await page_()
  await page.click('[data-g=deps]')
  await page.waitForSelector('#modal[open]')
  assert.equal(await page.evaluate(() => document.activeElement.name), 'depQuery')
  await page.keyboard.type('store')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await page.waitForSelector('#modal .g-conflict')
  await page.click('#modal [data-g=fix] >> nth=0')
  assert.equal(await page.locator('#modal .g-conflict').count(), 0)
  await page.fill('[name=depQuery]', 'khong-co')
  await page.waitForSelector('#modal .g-none')
  // The first Escape clears the search field, the second closes the dialog.
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#modal', { state: 'hidden' })
  assert.equal(await page.locator('.g-deps li').count(), 1)
  await page.click('.g-packages summary')
  assert.match(await page.textContent('.g-packages'), /react-dom/)
  await page.click('[data-g=drop]')
  assert.equal(await page.locator('.g-deps li').count(), 0)
})

test('errors stop the download and lead to the field', async (page_) => {
  const page = await page_()
  await page.fill('[name=name]', '')
  await page.click('[data-g=zip]')
  assert.equal(await page.evaluate(() => document.activeElement.name), 'name')
  assert.equal(await page.getAttribute('[name=name]', 'aria-invalid'), 'true')
})

test('share, reload, reset and broken links', async (page_) => {
  const page = await page_()
  await page.click('[data-g=preset][data-id=dashboard]')
  await page.fill('[name=name]', 'shared-app')
  await settle(page)
  await page.click('[data-g=share]')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  const stored = () => JSON.parse(localStorage.getItem('khoaforge:generator')).config
  await page.waitForTimeout(400)
  const mine = await page.evaluate(stored)
  await page.reload()
  await page.waitForSelector('#g-bar [data-g=zip]')
  assert.equal(await page.inputValue('[name=name]'), 'shared-app')

  const other = await page_({}, link.slice(link.indexOf('#')))
  assert.equal(await other.inputValue('[name=name]'), 'shared-app')
  const theirs = await other.evaluate(stored)
  for (const key of ['framework', 'templateId', 'themeIds', 'defaultThemeId', 'selectedComponents', 'selectedIcons', 'selectedBadges', 'deps'])
    assert(isDeepStrictEqual(theirs[key], mine[key]), key)
  // An edit leaves the link behind, so a reload keeps the edit.
  await other.fill('[name=name]', 'edited-app')
  assert.equal(await other.evaluate(() => location.hash), '#/generator')
  await other.waitForTimeout(400)
  await other.reload()
  await other.waitForSelector('#g-bar [data-g=zip]')
  assert.equal(await other.inputValue('[name=name]'), 'edited-app')

  await page.click('[data-g=reset]')
  await page.click('#ask [value=yes]')
  await page.waitForSelector('#ask', { state: 'hidden' })
  assert.equal(await page.inputValue('[name=name]'), 'my-awesome-app')
  const broken = await page_({}, '#/generator?framework=react-vite&template=nope&deps=evil&name=%3Cimg%20src=x%3E')
  assert.match(await broken.textContent('#g-notice'), /template.*evil|evil.*template/)
})

test('every preset downloads', async (page_) => {
  const page = await page_()
  for (const id of ['saas', 'dashboard', 'shop', 'blog', 'portfolio']) {
    await page.click(`[data-g=preset][data-id=${id}]`)
    await page.waitForTimeout(500)
    await ready(page)
    assert.equal(await page.locator('#g-bar .g-bad').count(), 0, id)
    assert((await archive(page, '[data-g=zip]')).name.endsWith('.zip'))
  }
})

test('English, stored for the next visit', async (page_) => {
  const page = await page_()
  await pick(page, 'lang', 'en')
  assert.match(await page.textContent('#g-h1'), /Project configuration/)
  await page.reload()
  await page.waitForSelector('#g-h1')
  assert.match(await page.textContent('#g-h1'), /Project configuration/)
})

test('no sideways scrolling, light and dark, from phone to desktop', async (page_) => {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) {
    const page = await page_({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800 })
    await page.click('#g-icon-grid [data-id] >> nth=0')
    for (const id of ['status', 'custom']) await pick(page, 'selectedBadges', id)
    for (const tab of ['source', 'preview']) {
      await page.click('#g-tab-' + tab)
      const wide = await page.evaluate(() => [...document.querySelectorAll('main *, header *')].filter((e) => !e.closest('.g-stage, .g-thumb, .g-code, .g-tree, [hidden], #lamp') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.outerHTML.slice(0, 90)))
      assert.deepEqual(wide, [], `${width} ${tab}`)
    }
    await page.context().close()
  }
})

test('the preview collapses, and tabs work with the arrow keys', async (page_) => {
  const page = await page_()
  await page.click('#g-collapse')
  assert.equal(await page.isVisible('#g-preview'), false)
  await page.click('#g-collapse')
  await page.focus('#g-tab-preview')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'g-tab-source')
  assert(await page.isVisible('#g-tree'))
})

test('every control has a name', async (page_) => {
  const page = await page_()
  await page.click('[data-g=preset][data-id=saas]')
  await page.waitForSelector('#g-icon-grid [data-id]')
  await page.click('#g-tab-source')
  await settle(page)
  const nameless = await page.evaluate(() =>
    [...document.querySelectorAll('main button, main input, main select, main iframe')]
      .filter((e) => !e.closest('[inert], [aria-hidden=true]') && !e.matches('[aria-hidden=true]'))
      .filter((e) => !(e.getAttribute('aria-label') || e.title || e.textContent.trim() || [...(e.labels || [])].some((l) => l.textContent.trim())))
      .map((e) => e.outerHTML.slice(0, 100)))
  assert.deepEqual(nameless, [])
})

for (const part of [0, 1, 2, 3])
  test(`templates and the library page fit every width, part ${part + 1} of 4`, async (page_) => {
    // Some pages slide in from the side, which is wider than the page for a moment.
    const page = await page_({ reducedMotion: 'reduce' })
    const documents = await page.evaluate(async (part) => {
      const { renderPreview } = await import('./generator/core/generate.js')
      const { defaultConfig } = await import('./generator/core/validate.js')
      const { COMPONENT_IDS, ICON_IDS, TEMPLATE_IDS } = await import('./generator/catalog/library.js')
      const extra = { themeIds: ['light', 'dark'], selectedComponents: COMPONENT_IDS.filter((_, i) => i % 4 === part), selectedIcons: ICON_IDS.slice(0, 40), selectedBadges: ['success', 'count', 'custom'] }
      const list = TEMPLATE_IDS.filter((_, i) => i % 4 === part)
      return [
        ['library', await renderPreview({ ...defaultConfig('html'), ...extra }, { page: 'library' })],
        ...(await Promise.all(list.map(async (templateId) => [templateId, await renderPreview({ ...defaultConfig('html'), ...extra, templateId })]))),
      ]
    }, part)
    const wide = []
    for (const [id, html] of documents) {
      // A new document each time, because the policy of the previous one would still apply.
      await page.goto('about:blank')
      await page.setContent(html)
      for (const width of [360, 800, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (extra > 0) wide.push(`${id} at ${width}: ${extra}`)
      }
    }
    assert.deepEqual(wide, [])
  })

// Longest first, four at a time. Each test has its own browser context, so they share nothing.
tests.reverse()
// Words after the command run only the tests with such a name.
const words = process.argv.slice(2)
if (words.length) tests.splice(0, tests.length, ...tests.filter(([name]) => words.some((w) => name.includes(w))))
await Promise.all(Array.from({ length: 4 }, async () => {
  while (tests.length) await execute(tests.shift())
}))
await browser.close()
server.close()
rmSync(downloads, { recursive: true, force: true })
console.log(`\n${results.filter(Boolean).length} of ${results.length} passed`)
process.exitCode = results.every(Boolean) ? 0 : 1
