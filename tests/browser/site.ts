// Every page except the Generator.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import type { Page } from 'playwright'
import components from '../../src/data/components.json' with { type: 'json' }
import { active, ADDRESS, archive, goOffline, ready, test, visit } from './harness.ts'

const PAGES = ['', 'components/', 'components/pricing/', 'component/holo-card/', 'templates/', 'template/saas-landing/', 'themes/', 'icons/', 'badges/', 'inspector/', 'ai/', 'bookmarks/', 'settings/', 'help/', 'privacy/', 'terms/', 'licenses/']
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText())
const theme = (page: Page) => page.evaluate(() => document.documentElement.style.getPropertyValue('--c-bg') || document.documentElement.getAttribute('style'))
const said = (page: Page, text: string | RegExp) => page.locator('#toast.visible', { hasText: text }).waitFor()
const total = async (page: Page) => Number((await page.textContent('#total'))!.match(/\d+/)![0])
const reaches = (page: Page, n: number) => page.waitForFunction((n) => document.querySelector('#total')!.textContent!.startsWith(n + ' /'), n)

test('every page opens with its own title and one heading', async (open) => {
  const page = await open()
  const titles = new Set<string>()
  for (const address of PAGES) {
    await page.goto(ADDRESS + address)
    // The designs in the cards have headings of their own, which stay inside them.
    assert.equal(await page.evaluate(() => document.querySelectorAll('main h1').length), 1, address)
    titles.add(await page.title())
    assert(await page.getAttribute('meta[name=description]', 'content'), address)
    assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), 'https://dangkhoa2004.github.io/KhoaForge/' + address)
  }
  assert.equal(titles.size, PAGES.length)
})

test('links of the old site still work', async (open) => {
  const page = await open()
  for (const [old, now] of [['#/components', 'components/'], ['#/component/holo-card', 'component/holo-card/'], ['#/components?q=nut', 'components/?q=nut'], ['#/generator?framework=html', 'generator/#framework=html']]) {
    await page.goto('about:blank')
    await page.goto(ADDRESS + old)
    await page.waitForURL(ADDRESS + now)
  }
  assert.equal((await page.request.get(ADDRESS + 'PRIVACY.md')).status(), 200)
})

test('components: search, category, address, and back to the same place', async (open) => {
  const page = await open({}, 'components/')
  assert.equal(await total(page), 150)
  await page.fill('#filters [name=q]', 'card')
  await page.waitForURL(/\?q=card$/)
  await page.waitForFunction(() => !document.querySelector('#total')!.textContent!.startsWith('150'))
  const found = await total(page)
  assert(found > 0 && found < 150)
  await page.fill('#filters [name=q]', '')
  await page.selectOption('#filters [name=category]', 'Pricing')
  await page.waitForURL(/components\/pricing\/$/)
  await reaches(page, components.filter((v) => v.category === 'Pricing').length)
  await page.selectOption('#filters [name=sort]', 'name')
  await page.waitForURL(/pricing\/\?sort=name$/)
  await page.reload()
  await page.waitForFunction(() => document.querySelector<HTMLSelectElement>('#filters [name=sort]')!.value === 'name')
  await visit(page, 'components/')
  await page.evaluate(() => scrollTo({ top: 2400, behavior: 'instant' }))
  const card = page.locator('.tile a.truncate').nth(16)
  await card.scrollIntoViewIfNeeded()
  await page.waitForTimeout(700)
  // The click itself can scroll the card into view.
  await page.evaluate(() => addEventListener('click', () => sessionStorage.setItem('place', String(scrollY)), { capture: true, once: true }))
  const name = await card.textContent()
  await card.click()
  await page.waitForFunction((text) => document.querySelector('main h1')?.textContent === text, name)
  assert.equal(await page.evaluate(() => scrollY), 0)
  const before = await page.evaluate(() => Number(sessionStorage.getItem('place')))
  assert(before > 800)
  await page.click('[data-do=back]')
  await page.waitForURL(ADDRESS + 'components/')
  await page.waitForFunction((y) => Math.abs(scrollY - y) < 5, before)
})

test('cards: designs run in the page and keep to themselves', async (open) => {
  const page = await open({}, 'components/')
  const card = async (id: string) => {
    const stage = page.locator(`[data-preview=${id}]`)
    await stage.scrollIntoViewIfNeeded()
    await stage.locator('kf-body').waitFor()
    return stage
  }
  assert.equal(await page.locator('.stage iframe').count(), 0)

  // The card is smaller than the page inside it, and the pointer still lands where it should.
  const slider = await card('elastic-slider')
  const track = (await slider.locator('svg').boundingBox())!
  await page.mouse.move(track.x + track.width / 2, track.y + track.height / 2)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width * 0.75, track.y + track.height / 2, { steps: 4 })
  await page.mouse.up()
  const value = Number(await slider.locator('kf-body').evaluate((body) => /\d+/.exec((body as HTMLElement).innerText)![0]))
  assert.ok(value > 65 && value < 90, `slider at ${value}`)

  // A dialog covers its card, not the site, and Escape closes it.
  const dialog = await card('archive-dialog')
  await dialog.locator('#show').click()
  await dialog.locator('dialog[open]').waitFor()
  const [outer, inner] = [(await dialog.boundingBox())!, (await dialog.locator('dialog').boundingBox())!]
  assert.ok(inner.x >= outer.x && inner.x + inner.width <= outer.x + outer.width + 1)
  await page.keyboard.press('Escape')
  await dialog.locator('dialog[open]').waitFor({ state: 'detached' })

  // Keys, links and forms of a design do nothing to the site.
  const address = page.url()
  const form = await card('email-sign-in')
  await form.locator('input').fill('a@example.com')
  await form.locator('input').press('/')
  await form.locator('input').press('Enter')
  const footer = await card('skyline-footer')
  await footer.locator('a').first().click()
  assert.equal(page.url(), address)
  assert.equal(await page.locator('#modal[open]').count(), 0)

  // A new theme reaches the cards without starting them again.
  await footer.locator('kf-page').evaluate((root) => (root.dataset.mark = '1'))
  await page.focus('#pull')
  await page.keyboard.press('Enter')
  await page.locator('[data-preview=skyline-footer] kf-page[data-mark][data-theme=light]').waitFor()
})
test('a design: preview, theme, size, code and copy', async (open) => {
  const page = await open({}, 'component/holo-card/')
  const frame = page.frameLocator('.canvas iframe')
  await frame.locator('html[data-theme=dark]').waitFor()
  await page.click('[data-do=mode]')
  await frame.locator('html[data-theme=light]').waitFor()
  await page.click('[data-do=size-mobile]')
  assert.equal(await page.getAttribute('.canvas', 'data-size'), 'mobile')
  await page.click('[data-do=tab-CSS]')
  assert((await page.textContent('pre code'))!.includes('--accent'))
  await page.click('[data-do=copy-full]')
  assert.match(await clipboard(page), /^<!doctype html>[\s\S]*data-theme="light"/)
  await page.click('[data-do=expand]')
  await page.frameLocator('#modal iframe').locator('body').waitFor()
  await page.keyboard.press('Escape')
  await page.waitForSelector('#modal', { state: 'hidden' })
  assert.equal(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.do), 'expand')
  await page.click('[data-do=reset]')
  await frame.locator('html[data-theme=dark]').waitFor()
  assert.equal(await page.getAttribute('.canvas iframe', 'sandbox'), 'allow-scripts allow-forms')
})

test('the interface is there before scripts and before the next page', async (open) => {
  const page = await open({}, 'components/')
  // The next page does not arrive until it is let through.
  let arrive = () => {}
  const wait = new Promise<void>((done) => (arrive = done))
  await page.route(/\/component\/holo-card\/.*\.txt/, async (route) => {
    await wait
    await route.continue()
  })
  await page.click('.tile a[href$="/component/holo-card/"]')
  await page.locator('.page-loading .screen').waitFor()
  arrive()
  await page.waitForURL(/component\/holo-card\/$/)
  await page.locator('.page-loading').waitFor({ state: 'detached' })
  await page.locator('.canvas .screen[data-loaded]').waitFor()
  // Without any script, the first screen is visible and its designs are skeletons.
  await page.route(/_next\/.*\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto(ADDRESS + 'templates/')
  const seen = await page.evaluate(() =>
    ['main h1', '.tile', '.tile .stage:empty'].map((part) => document.querySelector(part)!.checkVisibility({ opacityProperty: true })),
  )
  assert.deepEqual(seen, [true, true, true])
})

test('scrolling: the lamp swings on a canvas, the pointer waits, and everything is back after it', async (open) => {
  const page = await open({}, 'icons/')
  await page.waitForTimeout(1500)
  await page.mouse.move(700, 600)
  await page.evaluate(() => {
    const seen = { swinging: false, shield: false }
    Object.assign(window, { seen })
    const look = () => {
      seen.swinging ||= document.querySelector('#lamp')!.classList.contains('swinging')
      seen.shield ||= document.querySelector('.scroll-shield')!.hasAttribute('data-on')
      requestAnimationFrame(look)
    }
    look()
  })
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 300)
  await page.waitForFunction(() => scrollY > 1500)
  await page.waitForFunction(() => !document.querySelector('.scroll-shield')!.hasAttribute('data-on') && !document.querySelector('#lamp')!.classList.contains('swinging'))
  assert.deepEqual(await page.evaluate(() => (window as unknown as { seen: object }).seen), { swinging: true, shield: true })
  // Every icon on the screen has appeared, and none keeps an animation.
  await page.waitForFunction(() => {
    const shown = [...document.querySelectorAll('#symbols article')].filter((e) => e.getBoundingClientRect().bottom > 0 && e.getBoundingClientRect().top < innerHeight - 20)
    return shown.length > 10 && shown.every((e) => getComputedStyle(e).opacity === '1' && !e.getAnimations().length)
  })
})

test('search with the keyboard', async (open) => {
  const page = await open()
  await page.keyboard.press('Control+k')
  await page.waitForSelector('#modal[open] input')
  await page.keyboard.type('holographic card')
  await page.locator('#matches .result').first().waitFor()
  await page.keyboard.press('Enter')
  await page.waitForURL(/component\/holo-card\/$/)
  await page.waitForSelector('#modal', { state: 'hidden' })
  await page.click('[data-do=search]')
  await page.locator('#history .chip', { hasText: 'holographic card' }).waitFor()
  await page.keyboard.type('khong-co-gi-ca')
  await page.getByText('Không tìm thấy kết quả.').first().waitFor()
  // The first Escape clears the field.
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#modal', { state: 'hidden' })
})

test('likes, bookmarks, backup and restore', async (open) => {
  const page = await open({}, 'component/holo-card/')
  await page.click('main [data-do=like] >> nth=0')
  await page.click('main [data-do=save] >> nth=0')
  await page.waitForFunction(() => document.querySelector('#saved-count')!.textContent === '1')
  await page.click('header a[href="/KhoaForge/bookmarks/"]')
  await page.waitForFunction(() => document.querySelector('#total')?.textContent === '1 / 1 mẫu')
  await visit(page, 'settings/')
  await page.fill('main [name=name]', 'Lan Anh')
  await page.locator('main [name=name]').blur()
  await said(page, 'Đã lưu')
  const file = await archive(page, '[data-do=backup]')
  const backup = JSON.parse(readFileSync(file.path, 'utf8'))
  assert.deepEqual([backup.saves, backup.likes, backup.prefs.name], [['holo-card'], ['holo-card'], 'Lan Anh'])

  // Another browser, and a backup with a design that was made in an earlier version.
  const design = { ...components[0], id: 'local-test', slug: 'local-test', name: 'Mẫu cũ của tôi', published: true }
  writeFileSync(file.path, JSON.stringify({ ...backup, items: [design, { id: 'local-bad' }] }))
  const other = await open({}, 'settings/')
  await other.setInputFiles('#backup-file', file.path)
  await other.locator('#ask-title', { hasText: 'thêm 1 mẫu' }).waitFor()
  await other.click('#ask [value=yes]')
  await other.waitForFunction(() => document.querySelector('#who')!.textContent === 'Lan Anh')
  await other.goto(ADDRESS + 'components/?q=' + encodeURIComponent('Mẫu cũ'))
  // Anyone could have written it, so it does not run in the page like the library does.
  assert.equal(await other.getAttribute('.stage iframe', 'sandbox'), 'allow-scripts allow-forms')
  await other.click('.tile a.truncate')
  await other.waitForURL(/local\/\?id=local-test$/)
  await other.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Mẫu cũ của tôi')
  await other.reload()
  await other.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Mẫu cũ của tôi')
  await visit(other, 'settings/')
  writeFileSync(file.path, '{"type":"other"}')
  await other.setInputFiles('#backup-file', file.path)
  await said(other, 'không phải bản sao lưu')
})

test('themes: choose, keep without a flash, and the lamp', async (open) => {
  const page = await open({}, 'themes/')
  const dark = await theme(page)
  await page.click('[data-do=theme-ocean]')
  await page.waitForFunction((old) => document.documentElement.getAttribute('style') !== old, await page.evaluate(() => document.documentElement.getAttribute('style'))).catch(() => {})
  await page.waitForTimeout(900)
  const ocean = await theme(page)
  assert.notEqual(ocean, dark)
  // The first painted frame of the next page already has the theme.
  await page.addInitScript(() => requestAnimationFrame(() => ((window as { first?: string }).first = getComputedStyle(document.documentElement).backgroundColor)))
  await visit(page, 'icons/')
  await page.waitForTimeout(300)
  const [first, now] = await page.evaluate(() => [(window as { first?: string }).first, getComputedStyle(document.documentElement).backgroundColor])
  assert.equal(first, now)
  assert.equal(await theme(page), ocean)
  await page.focus('#pull')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light')
  await page.waitForTimeout(900)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
})

test('settings: theme, motion, reset and history', async (open) => {
  const page = await open({}, 'settings/')
  await page.locator('#look [name=theme][value=light]').check({ force: true })
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light')
  await page.locator('[name=reduce]').check({ force: true })
  await page.waitForFunction(() => document.documentElement.classList.contains('reduce'))
  await page.reload()
  await ready(page)
  assert(await page.isChecked('#look [name=theme][value=light]'))
  assert(await page.isChecked('[name=reduce]'))
  await page.click('[data-do=restore]')
  await page.click('#ask [value=yes]')
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark' && !document.documentElement.classList.contains('reduce'))
  await page.click('[data-do=bell]')
  await page.waitForSelector('#modal[open]')
  await page.mouse.click(4, 4)
  await page.waitForSelector('#modal', { state: 'hidden' })
})

test('icons: search, format, copy and animation', async (open) => {
  const page = await open({}, 'icons/')
  assert.equal(await page.locator('[data-symbol]').count(), 500)
  await page.fill('main input[type=search]', 'home')
  await page.waitForFunction(() => document.querySelectorAll('[data-symbol]').length < 20)
  await page.click('[data-symbol=home]')
  await said(page, 'Đã sao chép icon home')
  assert.match(await clipboard(page), /^<svg xmlns=.*<\/svg>$/s)
  await page.selectOption('#copy-kind', 'html')
  await page.click('[data-symbol=home]')
  await page.waitForFunction(async () => (await navigator.clipboard.readText()).startsWith('<span role="img" aria-label="home">'))
  await page.selectOption('main select >> nth=0', { index: 2 })
  await page.fill('main input[type=search]', '')
  await page.waitForFunction(() => document.querySelectorAll('[data-symbol]').length > 5)
})

test('badges: search, pages and copy', async (open) => {
  const page = await open({}, 'badges/')
  await page.waitForFunction(() => /\d/.test(document.querySelector('#badge-count')!.textContent!))
  const first = await page.textContent('#badges button')
  await page.locator('main .chip', { hasText: 'Sau' }).click()
  await page.waitForFunction((old) => document.querySelector('#badges button')?.textContent !== old, first)
  await page.fill('main input[type=search]', 'typescript')
  await page.waitForFunction(() => document.querySelectorAll('#badges button').length < 5)
  await page.click('#badges button')
  assert.match(await clipboard(page), /^!\[TypeScript\]\(https:\/\/img\.shields\.io\/badge\//)
})

test('inspector and assistant', async (open) => {
  const page = await open({}, 'inspector/')
  await page.locator('main [name="border-radius"]').fill('44')
  await page.locator('main .chip, main button', { hasText: 'CSS' }).first().click()
  assert.match(await clipboard(page), /border-radius: ?44px/)
  await page.selectOption('#inspect-item', 'holo-card')
  await page.waitForURL(/inspector\/\?id=holo-card$/)
  await page.locator('#test iframe').waitFor()
  await visit(page, 'ai/')
  await page.fill('main textarea', 'Create a purple pricing card')
  await page.click('main .pill-main')
  await page.locator('#output iframe').waitFor()
  await page.locator('#output button').first().click()
  assert.match(await clipboard(page), /^<!doctype html>/)
})

test('menus with mouse, keyboard and on a phone', async (open) => {
  const page = await open()
  await page.hover('[data-do=explore]')
  await page.waitForSelector('#explore:not([hidden])')
  await page.mouse.move(700, 600)
  await page.waitForSelector('#explore', { state: 'hidden' })
  await page.focus('[data-do=explore]')
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(() => document.activeElement?.closest('#explore'))
  await page.keyboard.press('Escape')
  await page.waitForSelector('#explore', { state: 'hidden' })
  assert.equal((await active(page)).text?.trim(), 'Explore')
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await phone.click('[data-do=menu]')
  await phone.click('#menu a[href="/KhoaForge/templates/"]')
  await phone.waitForURL(ADDRESS + 'templates/')
  await phone.waitForSelector('#menu', { state: 'hidden' })
})

test('the menu of a select and the color dialog', async (open) => {
  const page = await open({}, 'components/')
  await page.locator('#filters button.select').first().click()
  await page.waitForSelector('#options[open]')
  await page.keyboard.type('pri')
  await page.keyboard.press('Enter')
  await page.waitForURL(/components\/pricing\/$/)
  assert.match((await page.evaluate(() => document.activeElement!.getAttribute('aria-label')))!, /Pricing/)
  await visit(page, 'inspector/')
  await page.click('main [name=background]')
  await page.waitForSelector('#colors[open]')
  await page.getByLabel('HEX').fill('#12ab34')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#colors', { state: 'hidden' })
  assert.equal(await page.inputValue('main [name=background]'), '#12ab34')
  assert.match((await page.textContent('main pre'))!, /background: #12ab34/)
})

test('help: search and topics', async (open) => {
  const page = await open({}, 'help/')
  await page.fill('main input[type=search]', 'sao lưu')
  await page.waitForSelector('#basics', { state: 'hidden' })
  assert((await page.locator('main .topic').count()) > 0)
  await page.fill('main input[type=search]', 'zzzzzz')
  await page.waitForSelector('#nothing')
})

test('a visited site works offline', async (open) => {
  const page = await open()
  await page.evaluate(() => navigator.serviceWorker.ready)
  // The first visit fills the cache before the worker becomes active.
  await page.goto(ADDRESS + 'components/')
  await goOffline(page)
  await page.goto(ADDRESS + 'icons/')
  assert.equal(await page.locator('[data-symbol]').count(), 500)
  await page.click('nav.wide a[href="/KhoaForge/themes/"]')
  await page.waitForFunction(() => document.querySelector('main h1')?.textContent?.includes('Theme'))
})

test('no page is wider than the screen, and every control has a name', async (open) => {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 800]]) {
    const page = await open({ viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800, reducedMotion: 'reduce' })
    for (const address of PAGES) {
      await page.goto(ADDRESS + address)
      const wide = await page.evaluate(() => [...document.querySelectorAll('main *, header *, footer *')].filter((e) => !e.closest('.stage, .canvas, pre, [hidden], #lamp, #matrix') && e.getBoundingClientRect().right > innerWidth + 1 && document.documentElement.scrollWidth > innerWidth).map((e) => e.outerHTML.slice(0, 90)))
      assert.deepEqual(wide, [], `${address} at ${width}`)
      const nameless = await page.evaluate(() =>
        [...document.querySelectorAll('a, button, input, select, textarea, iframe')]
          .filter((e) => !e.closest('[inert], [aria-hidden=true], [hidden]'))
          .filter((e) => !(e.getAttribute('aria-label') || (e as HTMLElement).title || e.textContent?.trim() || e.querySelector('img')?.alt || [...((e as HTMLInputElement).labels ?? [])].some((l) => l.textContent?.trim() || l.getAttribute('aria-label'))))
          .map((e) => e.outerHTML.slice(0, 120)))
      assert.deepEqual(nameless, [], address)
    }
    await page.context().close()
  }
})
test('a design as code for one framework, as files and as a command', async (open) => {
  const page = await open({}, 'component/sky-toggle/')
  for (const [framework, name] of [['react-vite', 'SkyToggle.tsx'], ['vue-vite', 'SkyToggle.vue'], ['angular', 'SkyToggle.ts'], ['flutter-web', 'library_item.dart']]) {
    await page.click(`[data-do=framework-${framework}]`)
    await page.locator('#framework-code [data-file]').filter({ hasText: new RegExp(`^${name.replace('.', '\\.')}$`) }).waitFor()
    assert.equal(await page.locator('[data-do=copy-command]').count(), framework === 'react-vite' ? 1 : 0)
  }
  await page.click('[data-do=framework-react-vite]')
  await page.click('[data-do=copy-command]')
  const command = await page.evaluate(() => navigator.clipboard.readText())
  const path = /^npx shadcn@latest add https:\/\/dangkhoa2004\.github\.io\/KhoaForge\/(r\/sky-toggle\.json)$/.exec(command)?.[1]
  assert(path, command)
  const entry = await (await page.request.get(ADDRESS + path)).json()
  assert.equal(entry.name, 'sky-toggle')
  assert.equal((await page.request.get(ADDRESS + 'r/base.json')).status(), 200)
  await page.setViewportSize({ width: 390, height: 800 })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
  await page.click('[data-do=framework-none]')
  await page.waitForSelector('[data-do=tab-CSS]')
})
