// The account pages of the built site, against the emulators of Firebase.
import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import { EMULATOR, POLICY_VERSION } from '../../src/lib/account/config.ts'
import { ADDRESS, expectRefusal, goOffline, test, visit, type Open } from '../browser/harness.ts'

const AUTH = `http://127.0.0.1:${EMULATOR.auth}`
const PASSWORD = 'correct-horse-1'
let count = 0
const address = () => `visitor${++count}-${Date.now()}@example.com`

// A new browser that uses the emulators.
async function enter(open: Open, path: string, options = {}) {
  const page = await open(options)
  await page.evaluate((flag) => localStorage.setItem(flag, '1'), EMULATOR.flag)
  expectRefusal(page, /accounts:(signUp|signInWithPassword|sendOobCode|resetPassword|update)\b/)
  await visit(page, path)
  return page
}
async function agree(page: Page) {
  await page.check('[name=agree-terms]')
  await page.check('[name=agree-data]')
}
async function register(page: Page, email: string, name = 'Minh Anh') {
  await visit(page, 'register/')
  await page.fill('#register [name=name]', name)
  await page.fill('#register [name=email]', email)
  await page.fill('#register [name=password]', PASSWORD)
  await page.fill('#register [name=again]', PASSWORD)
  await agree(page)
  await page.click('#register .pill-main')
  await page.waitForURL(ADDRESS + 'verify-email/')
}
async function signIn(page: Page, email: string, password = PASSWORD) {
  await visit(page, 'login/')
  await page.fill('#login [name=email]', email)
  await page.fill('#login [name=password]', password)
  await page.click('#login .pill-main')
}
const synced = (page: Page) => page.waitForSelector('#sync-state[data-state=idle]:has-text("Đã đồng bộ")')
async function codeFor(email: string, type: string) {
  for (let i = 0; i < 40; i++) {
    const { oobCodes } = await (await fetch(`${AUTH}/emulator/v1/projects/demo-khoaforge/oobCodes`)).json()
    const found = oobCodes.filter((v: { email: string; requestType: string }) => v.email === email && v.requestType === type).at(-1)
    if (found) return found.oobCode as string
    await new Promise((done) => setTimeout(done, 100))
  }
  throw Error('No email for ' + email)
}
const likes = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('khoaforge:likes') ?? '[]') as string[])
const toastSays = (page: Page, text: string) => page.locator('#toast.visible', { hasText: text }).waitFor()

test('account: register, confirm the email, sign out and in again', async (open) => {
  const page = await enter(open, 'login/')
  const email = address()
  await page.click('main a[href$="/register/"]')
  await page.waitForURL(ADDRESS + 'register/')
  await page.waitForSelector('#register')
  await page.fill('#register [name=name]', 'Minh Anh')
  await page.fill('#register [name=email]', email)
  await page.fill('#register [name=password]', PASSWORD)
  await page.fill('#register [name=again]', PASSWORD + 'x')
  await agree(page)
  await page.click('#register .pill-main')
  await page.locator('[role=alert]', { hasText: 'không giống nhau' }).waitFor()
  await page.fill('#register [name=again]', PASSWORD)
  await page.click('#register .pill-main')
  await page.waitForURL(ADDRESS + 'verify-email/')
  await page.click('[data-do=check-verified]')
  await page.locator('[role=alert]', { hasText: 'chưa được xác minh' }).waitFor()
  // The email leads to one address for everything, which passes the code on.
  await visit(page, `account/action/?mode=verifyEmail&oobCode=${await codeFor(email, 'VERIFY_EMAIL')}&lang=vi`)
  await page.waitForURL(/verify-email\/\?oobCode=/)
  await page.getByText('Đã xác minh email').first().waitFor()
  await page.click('main a[href$="/profile/"]')
  await page.waitForURL(ADDRESS + 'profile/')
  assert.equal((await page.textContent('#account-email'))!.trim(), email)
  assert.equal(await page.textContent('#who'), 'Minh Anh')
  assert.equal(await page.getByText('Email chưa được xác minh').count(), 0)
  await synced(page)
  // The menu knows who is there, also after a reload.
  await page.reload()
  await page.click('[data-do=user]')
  await page.locator('#user a[href$="/profile/"]').waitFor()
  assert.equal(await page.locator('#user a').count(), 2)
  assert.equal(await page.locator('header .sign-in').count(), 0)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#user', { state: 'hidden' })
  await page.click('[data-do=sign-out]')
  await page.waitForURL(ADDRESS)
  await page.locator('header .sign-in').waitFor()
  await signIn(page, email, 'wrong-password')
  await page.locator('[role=alert]', { hasText: 'Email hoặc mật khẩu không đúng' }).waitFor()
  await page.fill('#login [name=password]', PASSWORD)
  await page.click('#login .pill-main')
  await page.waitForURL(ADDRESS + 'profile/')
  // Someone who is signed in does not stay on the sign-in page.
  await page.goto(ADDRESS + 'login/')
  await page.waitForURL(ADDRESS + 'profile/')
})

test('account: an address is used once, and a forgotten password is replaced', async (open) => {
  const page = await enter(open, 'login/')
  const email = address()
  await register(page, email)
  await visit(page, 'profile/')
  await page.click('[data-do=sign-out]')
  await page.waitForURL(ADDRESS)
  await visit(page, 'register/')
  await page.fill('#register [name=name]', 'Khác')
  await page.fill('#register [name=email]', email)
  await page.fill('#register [name=password]', PASSWORD)
  await page.fill('#register [name=again]', PASSWORD)
  await agree(page)
  await page.click('#register .pill-main')
  await page.locator('[role=alert]', { hasText: 'đã có tài khoản' }).waitFor()
  // An unknown address gets the same answer as a known one.
  for (const [i, to] of ['nobody@example.com', email].entries()) {
    await visit(page, 'forgot-password/')
    await page.fill('#forgot [name=email]', to)
    await page.click('#forgot .pill-main')
    await page.getByText('Hãy kiểm tra hộp thư').waitFor()
    assert.equal(await page.locator('.account-problem:visible').count(), 0, String(i))
  }
  const code = await codeFor(email, 'PASSWORD_RESET')
  await visit(page, `account/action/?mode=resetPassword&oobCode=${code}`)
  await page.waitForURL(/reset-password\/\?oobCode=/)
  await page.getByText(email).waitFor()
  await page.fill('#reset [name=password]', 'another-horse-2')
  await page.fill('#reset [name=again]', 'another-horse-2')
  await page.click('#reset .pill-main')
  await page.getByText('Đã đổi mật khẩu').waitFor()
  await visit(page, 'reset-password/?oobCode=' + code)
  await page.getByText('Cần một liên kết mới').waitFor()
  await visit(page, 'reset-password/')
  await page.getByText('Cần một liên kết mới').waitFor()
  await signIn(page, email, 'another-horse-2')
  await page.waitForURL(/verify-email|profile/)
})

test('account: two devices share likes, bookmarks and preferences', async (open) => {
  const email = address()
  const first = await enter(open, 'components/')
  // A guest gets a button to sign in, and registering starts on that page.
  assert.equal(await first.locator('[data-do=user], #user, header a[href$="/register/"], :is(header, footer) :is(a[href$="/bookmarks/"], a[href$="/profile/"])').count(), 0)
  await first.click('header .sign-in')
  await first.click('main a[href$="/register/"]')
  await first.waitForURL(ADDRESS + 'register/')
  await register(first, email, 'Hai Máy')
  await first.evaluate(() => localStorage.setItem('khoaforge:likes', '["holo-card","sky-toggle"]'))
  await visit(first, 'profile/')
  await synced(first)
  await visit(first, 'themes/')
  await first.click('[data-do=theme-ocean]')
  await first.waitForFunction(() => JSON.parse(localStorage.getItem('khoaforge:prefs') ?? '{}').theme === 'ocean')
  await first.waitForTimeout(3000)

  const second = await enter(open, 'login/')
  await second.evaluate(() => localStorage.setItem('khoaforge:likes', '["elastic-slider"]'))
  await signIn(second, email)
  await second.waitForURL(/verify-email|profile/)
  await visit(second, 'profile/')
  await synced(second)
  assert.deepEqual((await likes(second)).sort(), ['elastic-slider', 'holo-card', 'sky-toggle'])
  assert.deepEqual(await second.evaluate(() => { const p = JSON.parse(localStorage.getItem('khoaforge:prefs')!); return [p.theme, p.name] }), ['ocean', 'Hai Máy'])
  // The theme shows at once, without a reload.
  assert.equal(await second.evaluate(() => document.documentElement.style.getPropertyValue('--c-bg')), await first.evaluate(() => document.documentElement.style.getPropertyValue('--c-bg')))
  // A removal on the second device reaches the first, and nothing comes back.
  await second.evaluate(() => localStorage.setItem('khoaforge:likes', JSON.stringify(JSON.parse(localStorage.getItem('khoaforge:likes')!).filter((v: string) => v !== 'holo-card'))))
  await visit(second, 'profile/')
  await synced(second)
  await visit(first, 'profile/')
  await synced(first)
  assert.deepEqual((await likes(first)).sort(), ['elastic-slider', 'sky-toggle'])
  // Without a connection the change waits here.
  await goOffline(first)
  await first.click('[data-do=sync]')
  await first.waitForSelector('#sync-state[data-state=failed]', { timeout: 25000 })
  await first.context().setOffline(false)
  await synced(first)
})

test('account: signing out leaves nothing here, and the next account gets nothing of the last', async (open) => {
  const page = await enter(open, 'login/')
  const [one, two] = [address(), address()]
  await register(page, one, 'Người Một')
  await page.evaluate(() => localStorage.setItem('khoaforge:likes', '["holo-card"]'))
  await visit(page, 'profile/')
  await synced(page)
  // Another tab of the same visitor, which still holds the data in memory.
  const tab = await page.context().newPage()
  await visit(tab, 'profile/')
  await synced(tab)
  await page.click('[data-do=sign-out]')
  await page.waitForURL(ADDRESS)
  await page.locator('header .sign-in').waitFor()
  assert.deepEqual(await likes(page), [])
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('khoaforge') && key !== 'khoaforge-emulator')), [])
  await tab.waitForURL(ADDRESS)
  await tab.goto(ADDRESS + 'profile/')
  await tab.waitForURL(ADDRESS + 'login/')
  await tab.close()
  await register(page, two, 'Người Hai')
  await visit(page, 'profile/')
  await synced(page)
  assert.deepEqual(await likes(page), [])
  assert.equal(await page.textContent('#who'), 'Người Hai')
  // Changes that did not reach the account are not dropped without asking.
  await goOffline(page)
  await page.fill('main [name=role]', 'Designer')
  await page.locator('main [name=role]').blur()
  await page.click('[data-do=sign-out]')
  await page.locator('#ask-title', { hasText: 'Vẫn đăng xuất?' }).waitFor({ timeout: 25000 })
  await page.click('#ask [value=""]')
  assert.equal(await page.textContent('#what'), 'Designer')
  await page.context().setOffline(false)
  await synced(page)
  await page.click('[data-do=sign-out]')
  await page.waitForURL(ADDRESS)
  await signIn(page, one)
  await page.waitForURL(/verify-email|profile/)
  await visit(page, 'profile/')
  await synced(page)
  assert.deepEqual(await likes(page), ['holo-card'])
  assert.equal(await page.textContent('#who'), 'Người Một')
})

test('account: signing in leads back to the page that needed it', async (open) => {
  const page = await enter(open, '')
  const email = address()
  await page.goto(ADDRESS + 'generator/#framework=vue-vite&name=from-link')
  await page.waitForURL(ADDRESS + 'login/')
  await page.click('main a[href$="/register/"]')
  await page.waitForURL(ADDRESS + 'register/')
  await page.fill('#register [name=name]', 'Minh Anh')
  await page.fill('#register [name=email]', email)
  await page.fill('#register [name=password]', PASSWORD)
  await page.fill('#register [name=again]', PASSWORD)
  await agree(page)
  await page.click('#register .pill-main')
  await page.waitForURL(ADDRESS + 'verify-email/')
  await page.getByText('Để sau, tiếp tục').click()
  await page.waitForSelector('#g-bar [data-g=zip]')
  assert.equal(await page.inputValue('[name=name]'), 'from-link')
  assert(await page.locator('[name=framework][value=vue-vite]').isChecked())
  // It also opens directly now, and a like stays.
  await visit(page, 'generator/')
  await page.waitForSelector('#g-bar [data-g=zip]')
  await visit(page, 'component/holo-card/')
  await page.locator('main [data-do=like]').first().click()
  await page.waitForFunction(() => localStorage.getItem('khoaforge:likes') === '["holo-card"]')
  await visit(page, 'account/action/?mode=verifyEmail&oobCode=' + (await codeFor(email, 'VERIFY_EMAIL')))
  await page.getByText('Đã xác minh email').first().waitFor()
  await visit(page, 'profile/')
  await synced(page)
  await page.click('[data-do=sign-out]')
  await page.waitForURL(ADDRESS)
  // A guest who presses the heart comes back to the same list.
  await visit(page, 'components/?q=holo')
  await page.locator('main [data-do=like]').first().click()
  await page.waitForURL(ADDRESS + 'login/')
  await page.fill('#login [name=email]', email)
  await page.fill('#login [name=password]', PASSWORD)
  await page.click('#login .pill-main')
  await page.waitForURL(ADDRESS + 'components/?q=holo')
})

test('account: nothing happens before both boxes are ticked, and the yes is kept', async (open) => {
  const page = await enter(open, 'login/')
  assert.deepEqual([await page.isChecked('[name=agree-terms]'), await page.isChecked('[name=agree-data]')], [false, false])
  let windows = 0
  page.on('popup', () => windows++)
  await page.click('[data-do=with-google]')
  await page.locator('[role=alert]', { hasText: 'đánh dấu hai ô' }).waitFor()
  await page.check('[name=agree-terms]')
  await page.click('[data-do=with-google]')
  await page.waitForTimeout(500)
  assert.equal(windows, 0)
  await visit(page, 'register/')
  await page.fill('#register [name=name]', 'An')
  const email = address()
  await page.fill('#register [name=email]', email)
  await page.fill('#register [name=password]', PASSWORD)
  await page.fill('#register [name=again]', PASSWORD)
  await page.click('#register .pill-main')
  await page.locator('[role=alert]', { hasText: 'đánh dấu hai ô' }).waitFor()
  await agree(page)
  await page.click('#register .pill-main')
  await page.waitForURL(ADDRESS + 'verify-email/')
  const kept = async () => {
    const { documents = [] } = await (await fetch(`http://127.0.0.1:${EMULATOR.firestore}/v1/projects/demo-khoaforge/databases/(default)/documents/consents`, { headers: { authorization: 'Bearer owner' } })).json()
    const { userInfo } = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/demo-khoaforge/accounts:query`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: '{}' })).json()
    uid ||= userInfo.find((v: { email: string }) => v.email === email).localId
    return documents.find((v: { name: string }) => v.name.endsWith('/' + uid))?.fields
  }
  let uid = ''
  for (let i = 0; i < 40 && !(await kept()); i++) await page.waitForTimeout(100)
  assert.equal((await kept()).version.stringValue, POLICY_VERSION)
  // Leaving removes it together with the account.
  await visit(page, 'profile/')
  await page.click('[data-do=delete-account]')
  await page.fill('#delete-account [name=password]', PASSWORD)
  await page.click('#delete-account .pill-danger')
  await page.click('#ask [value=yes]')
  await page.waitForURL(ADDRESS)
  assert.equal(await kept(), undefined)
})

test('account: change the password and delete the account', async (open) => {
  const page = await enter(open, 'login/')
  const email = address()
  await register(page, email)
  await visit(page, 'profile/')
  await synced(page)
  const change = async (old: string) => {
    await page.fill('#change-password [name=old]', old)
    await page.fill('#change-password [name=password]', 'third-horse-3')
    await page.fill('#change-password [name=again]', 'third-horse-3')
    await page.click('#change-password .pill-main')
  }
  await page.click('[data-do=change-password]')
  await change('not-this-one')
  await page.locator('#change-password [role=alert]', { hasText: 'không đúng' }).waitFor()
  await change(PASSWORD)
  await toastSays(page, 'Đã đổi mật khẩu')
  await page.click('[data-do=delete-account]')
  await page.fill('#delete-account [name=password]', 'third-horse-3')
  await page.click('#delete-account .pill-danger')
  await page.click('#ask [value=yes]')
  await page.waitForURL(ADDRESS)
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('khoaforge') && key !== 'khoaforge-emulator')), [])
  const users = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/demo-khoaforge/accounts:query`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: '{}' })).json()
  assert(!JSON.stringify(users).includes(email))
  await signIn(page, email, 'third-horse-3')
  await page.locator('[role=alert]', { hasText: 'không đúng' }).waitFor()
})

test('account: pages fit a phone and visitors without an account load nothing of Firebase', async (open) => {
  const page = await enter(open, '', { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  const loaded: string[] = []
  page.on('response', async (r) => /_next\/static\/.*\.js/.test(r.url()) && (await r.text().catch(() => '')).includes('identitytoolkit') && loaded.push(r.url()))
  await visit(page, 'components/')
  await page.waitForTimeout(2500)
  assert.deepEqual(loaded, [])
  await page.click('[data-do=menu]')
  await page.locator('#menu a[href$="/login/"]').click()
  await page.waitForURL(ADDRESS + 'login/')
  for (const path of ['login/', 'register/', 'forgot-password/', 'reset-password/', 'verify-email/', 'profile/', 'account/action/']) {
    await visit(page, path)
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, path)
    // The profile leads a guest to the sign-in page, and both have one.
    assert((await page.locator('meta[name=robots][content*=noindex]').count()) > 0, path)
  }
})
