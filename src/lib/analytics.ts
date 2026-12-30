import { POLICY_VERSION } from './account/config.ts'
import { whenIdle } from './device.ts'
import { BASE, withoutSlash } from './routes.ts'
import { createStore, useStore } from './store.ts'

// Google Analytics, only for visitors who agreed. Until then nothing is loaded from Google.
const ID = 'G-XP6G5V1KFZ'
const KEY = 'khoaforge-analytics'
// The links in emails open these pages with a secret code, so they are never counted.
const PRIVATE = ['/account/action', '/reset-password', '/verify-email']
const COOKIE_DAYS = 180

// null where nothing is measured, such as on the computer of a developer.
type Choice = 'yes' | 'no' | 'unasked' | null
function readChoice(): Choice {
  if (typeof window === 'undefined') return null
  try {
    if (['localhost', '127.0.0.1'].includes(location.hostname) && !localStorage.getItem(KEY + '-test')) return null
    const stored = localStorage.getItem(KEY)
    if (stored === 'yes' || stored === 'no') return stored
  } catch {
    // An answer that cannot be stored would be asked for on every page.
    return null
  }
  return (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ? 'no' : 'unasked'
}
const store = createStore<Choice>(readChoice())
export const useAnalytics = () => useStore(store, null)

type Tagged = { dataLayer?: unknown[]; [disabled: `ga-disable-${string}`]: boolean }
const tagged = () => window as unknown as Tagged
// Google reads the arguments object itself, an array would be ignored.
const gtag: (...values: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  ;(tagged().dataLayer ??= []).push(arguments)
}
interface View {
  page_location: string
  page_referrer: string
  page_title: string
}
// Views that wait for the script of Google. null before anything was asked of it.
let waiting: View[] | null = null
let ready = false
let last = ''
// The part of an address behind the path can hold a search, so it stays here.
const plain = (address: string) => {
  const { origin, pathname } = new URL(address)
  return origin === location.origin ? origin + pathname : origin + '/'
}
// By itself the script also reports every change of the address, with the search in it. It is
// therefore switched off except for the moment in which it takes one of these views.
function send(view: View) {
  tagged()[`ga-disable-${ID}`] = false
  gtag('set', view)
  gtag('event', 'page_view', view)
  tagged()[`ga-disable-${ID}`] = true
}
function start({ page_location, page_referrer }: View) {
  tagged()[`ga-disable-${ID}`] = true
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
  const options = {
    send_page_view: false,
    page_location,
    page_referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    // Other projects share this domain on GitHub Pages.
    cookie_path: BASE + '/',
    cookie_expires: COOKIE_DAYS * 24 * 60 * 60,
  }
  // The property has settings of its own that win over "config". Only "set" before "js" beats them.
  gtag('set', options)
  gtag('js', new Date())
  gtag('config', ID, options)
  whenIdle(() => {
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID
    script.onload = () =>
      setTimeout(() => {
        ready = true
        if (store.get() === 'yes') waiting!.forEach(send)
        waiting = []
      }, 300)
    document.head.append(script)
  }, 1000)
}
export function countPage(path: string) {
  if (store.get() !== 'yes' || PRIVATE.includes(withoutSlash(path))) return
  const page = location.origin + BASE + path
  if (page === last) return
  const view = { page_location: page, page_referrer: last || (document.referrer && plain(document.referrer)), page_title: document.title }
  last = page
  if (ready) return send(view)
  if (waiting) return void waiting.push(view)
  waiting = [view]
  start(view)
}
export function chooseAnalytics(agreed: boolean) {
  try {
    localStorage.setItem(KEY, agreed ? 'yes' : 'no')
    // When, and to which version of the policy.
    localStorage.setItem(KEY + '-at', `${new Date().toISOString()} ${POLICY_VERSION}`)
  } catch {
    // The choice then holds until the page is closed.
  }
  if (!agreed) {
    last = ''
    if (waiting) waiting = []
    for (const [name] of document.cookie.split('; ').map((part) => part.split('=')))
      if (/^_ga(_|$)/.test(name)) for (const domain of ['', '; domain=' + location.hostname]) document.cookie = `${name}=; path=${BASE}/; max-age=0${domain}`
  }
  store.set(agreed ? 'yes' : 'no')
}
