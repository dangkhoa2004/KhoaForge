// Runs tests against the built site in Chromium. Every test gets browser contexts of its own.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, type BrowserContext, type BrowserContextOptions, type Page } from 'playwright'
import { serve } from '../../scripts/serve.ts'
import { annotate } from '../annotate.ts'

// Without accounts every page is open. Everyone else starts as a guest.
export type Options = BrowserContextOptions & { accounts?: boolean }
export type Open = (options?: Options, path?: string) => Promise<Page>
type Run = (open: Open) => Promise<unknown>
const tests: [string, Run][] = []
export const test = (name: string, run: Run) => void tests.push([name, run])

const site = await serve()
export const ADDRESS = site.address
export const FAILURES = join(tmpdir(), 'khoaforge-ui')
const downloads = mkdtempSync(join(tmpdir(), 'khoaforge-ui-'))
const browser = await chromium.launch({ channel: process.env.CHANNEL })

const offline = new WeakSet<BrowserContext>()
// From here on, requests that fail are expected. What the page does with them is up to the test.
export async function goOffline(page: Page) {
  offline.add(page.context())
  await page.context().setOffline(true)
}
// Requests that the server is meant to refuse, such as a sign-in with a wrong password.
const refused = new WeakMap<BrowserContext, RegExp>()
export const expectRefusal = (page: Page, address: RegExp) => void refused.set(page.context(), address)
// Pages react to clicks once React has taken over, and to keys a moment later, after its effects
// have run. SiteEffects sets --zoom in one of them.
export const ready = (page: Page) =>
  page.waitForFunction(() => Object.keys(document.querySelector('header button') ?? {}).some((key) => key.startsWith('__react')) && document.documentElement.style.getPropertyValue('--zoom'))
export async function visit(page: Page, path: string) {
  await page.goto(ADDRESS + path)
  await ready(page)
}
async function open(problems: string[], { accounts = true, ...options }: Options = {}, path = '') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN', ...options })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(ADDRESS).origin })
  // Badge pictures come from another site, which the tests leave alone.
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="28"/>' }))
  if (!accounts)
    await context.addInitScript(() => {
      try {
        localStorage.setItem('khoaforge-emulator', 'off')
      } catch {
        // The frame of a design has no storage.
      }
    })
  // Tests run at the same time and would overwrite each other's copies in the real clipboard.
  await context.addInitScript(() => {
    if (!('Clipboard' in globalThis)) return
    let copied = ''
    Clipboard.prototype.writeText = async (text) => void (copied = text)
    Clipboard.prototype.readText = async () => copied
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const meant = (address: string) => refused.get(context)?.test(address)
  page.on('console', (m) => m.type() === 'error' && !offline.has(context) && !meant(m.location().url) && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(String(e.stack)))
  // Leaving a page cancels what it was still loading.
  page.on('requestfailed', (r) => !offline.has(context) && r.failure()?.errorText !== 'net::ERR_ABORTED' && problems.push(`failed ${r.url()} ${r.failure()?.errorText}`))
  page.on('response', (r) => r.status() >= 400 && !(r.status() === 400 && meant(r.url())) && problems.push(r.status() + ' ' + r.url()))
  await visit(page, path)
  return page
}
async function execute(name: string, run: Run) {
  const problems: string[] = []
  const pages: Page[] = []
  let passed = true
  try {
    await run(async (...args) => {
      const page = await open(problems, ...args)
      pages.push(page)
      return page
    })
    assert.deepEqual(problems, [], 'console or network problems')
    console.log('ok   ' + name)
  } catch (error) {
    passed = false
    const reason = `${String((error as Error).stack).slice(0, 1500)}\n${problems.join('\n').slice(0, 600)}`
    console.log(`FAIL ${name}\n${reason}`)
    annotate(name, reason)
    const path = join(FAILURES, name.replace(/\W+/g, '-').slice(0, 60) + '.png')
    await pages.at(-1)?.screenshot({ path }).catch(() => {})
  }
  for (const page of pages) await page.context().close()
  return passed
}
// Words after the command run only the tests with such a name.
export async function runAll(words: string[]) {
  const queue = tests.filter(([name]) => !words.length || words.some((w) => name.includes(w)))
  const results: boolean[] = []
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) results.push(await execute(...next))
    }),
  )
  await browser.close()
  site.close()
  rmSync(downloads, { recursive: true, force: true })
  console.log(`\n${results.filter(Boolean).length} of ${results.length} passed`)
  if (!results.every(Boolean)) {
    console.log('Pictures of the failures: ' + FAILURES)
    process.exitCode = 1
  }
}

export async function archive(page: Page, button: string) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click(button)])
  const path = join(downloads, Math.random().toString(36).slice(2) + download.suggestedFilename())
  await download.saveAs(path)
  return { name: download.suggestedFilename(), path }
}
const python = ['python3', 'python'].find((name) => spawnSync(name, ['--version']).status === 0)
// The files of a ZIP, or nothing where Python is missing.
export function unzip(path: string): Record<string, string> | null {
  if (!python) return null
  const code = 'import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode() for n in z.namelist()}))'
  const run = spawnSync(python, ['-I', '-c', code, path], { encoding: 'utf8', maxBuffer: 1e8 })
  assert.equal(run.status, 0, run.stderr)
  return JSON.parse(run.stdout)
}
export const active = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLInputElement
    return { id: e.id, name: e.name, text: e.textContent, g: e.dataset.g }
  })
