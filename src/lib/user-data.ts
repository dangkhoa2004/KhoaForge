import { createStore, useStore } from './store.ts'
import type { Item } from './types.ts'

// Everything a visitor saves stays in this browser, under keys that start with "khoaforge:".
export interface Prefs {
  name: string
  role: string
  bio: string
  theme: string
  size: DeviceSize
  lite: 'auto' | 'on' | 'off'
  reduce: boolean
}
export type DeviceSize = 'desktop' | 'tablet' | 'mobile'
export interface Note {
  text: string
  time: string
  read: boolean
}
export interface UserData {
  prefs: Prefs
  items: Item[]
  likes: string[]
  saves: string[]
  recent: string[]
  notes: Note[]
}
export const DEFAULTS: Prefs = { name: 'Khách', size: 'desktop', theme: 'dark', reduce: false, lite: 'auto', role: '', bio: '' }
export const PREFIX = 'khoaforge:'
export const SIZES: DeviceSize[] = ['desktop', 'tablet', 'mobile']
const EMPTY: UserData = { prefs: DEFAULTS, items: [], likes: [], saves: [], recent: [], notes: [] }

function read(key: keyof UserData): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null')
  } catch {
    return null
  }
}
export const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [])
const isStrings = (value: unknown) => Array.isArray(value) && value.every((x) => typeof x === 'string')
const filled = (value: unknown) => typeof value === 'string' && value.trim() !== ''

// Stored designs and backups are outside input, so every field is checked before use.
export function isItem(value: unknown): value is Item {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  const overview = (v.overview ?? {}) as Record<string, unknown>
  return (
    ['name', 'description', 'category', 'author', 'html'].every((k) => filled(v[k])) &&
    ['css', 'javascript'].every((k) => typeof v[k] === 'string') &&
    isStrings(v.tags) &&
    ['purpose', 'usage', 'customization', 'responsive'].every((k) => filled(overview[k])) &&
    isStrings(overview.features) &&
    (overview.features as string[]).length > 0 &&
    isStrings(overview.technologies) &&
    typeof v.id === 'string' &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.id) &&
    v.slug === v.id &&
    Number.isInteger(v.likes) &&
    (v.likes as number) >= 0 &&
    typeof v.createdAt === 'string' &&
    Number.isFinite(Date.parse(v.createdAt))
  )
}
export function cleanPrefs(value: unknown): Prefs {
  const given = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const same = Object.entries(DEFAULTS).filter(([key, fallback]) => typeof given[key] === typeof fallback)
  const prefs = { ...DEFAULTS, ...(Object.fromEntries(same.map(([key]) => [key, given[key]])) as Partial<Prefs>) }
  if (!SIZES.includes(prefs.size)) prefs.size = DEFAULTS.size
  if (!['auto', 'on', 'off'].includes(prefs.lite)) prefs.lite = 'auto'
  prefs.name = prefs.name.trim().slice(0, 60) || DEFAULTS.name
  return prefs
}
function load(): UserData {
  const items = read('items')
  const notes = read('notes')
  const known = new Set<string>()
  return {
    prefs: cleanPrefs(read('prefs')),
    items: (Array.isArray(items) ? items : []).filter((v): v is Item => isItem(v) && v.id.startsWith('local-') && !known.has(v.id) && !!known.add(v.id)),
    likes: strings(read('likes')),
    saves: [...new Set(strings(read('saves')))],
    recent: strings(read('recent')),
    notes: (Array.isArray(notes) ? notes : []).filter((n): n is Note => typeof n?.text === 'string' && n.text !== 'Đã áp dụng giao diện'),
  }
}

const store = createStore<UserData>(typeof window === 'undefined' ? EMPTY : load())
export const userData = store.get
export const useUserData = () => useStore(store, EMPTY)
export const subscribeUserData = store.subscribe
export const reloadUserData = () => store.set(load())

const failures = new Set<() => void>()
// Called when the browser refuses to store something.
export const onSaveFailed = (listener: () => void) => {
  failures.add(listener)
  return () => failures.delete(listener)
}
export function save<K extends keyof UserData>(key: K, value: UserData[K]) {
  try {
    const text = JSON.stringify(value)
    if (key === 'items' && text.length > 1500000) throw Error('Too large')
    localStorage.setItem(PREFIX + key, text)
  } catch {
    failures.forEach((listener) => listener())
    return false
  }
  store.set({ ...store.get(), [key]: value })
  return true
}
// Removes what belongs to an account. Own designs, their bookmarks and the light mode belong to the
// device and stay.
export function forgetUserData() {
  const { prefs, saves } = store.get()
  const own = saves.filter((id) => id.startsWith('local-'))
  try {
    for (const key of ['prefs', 'likes', 'saves', 'recent', 'notes']) localStorage.removeItem(PREFIX + key)
  } catch {
    // Without storage there is nothing to remove.
  }
  store.set({ ...EMPTY, items: store.get().items })
  if (own.length) save('saves', own)
  if (prefs.lite !== DEFAULTS.lite) save('prefs', { ...DEFAULTS, lite: prefs.lite })
}
// Bookmarks of designs that no longer exist would only make the counter wrong.
export function dropUnknownSaves(ids: Set<string>) {
  const { saves, items } = store.get()
  const own = new Set(items.map((v) => v.id))
  const known = saves.filter((id) => ids.has(id) || own.has(id))
  if (known.length !== saves.length) store.set({ ...store.get(), saves: known })
}
export function storageSize() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .reduce((sum, key) => sum + (localStorage.getItem(key)?.length ?? 0), 0)
  } catch {
    return 0
  }
}
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
