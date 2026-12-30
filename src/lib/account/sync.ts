import { createStore } from '../store.ts'
import { isLocal } from '../routes.ts'
import { DEFAULTS, save, subscribeUserData, userData } from '../user-data.ts'
import { merge, same, toShared, type Shared } from './merge.ts'

// Keeps likes, bookmarks and preferences equal on every device of an account.
export const syncStore = createStore<{ state: 'idle' | 'busy' | 'failed'; time: number }>({ state: 'idle', time: 0 })

// The state that this device and an account last agreed on. It stays after signing out, so that
// the next sign-in knows what is new here and what came from which account.
interface Base {
  uid: string
  shared: Shared
}
const KEY = 'khoaforge-synced'
// The name of someone who never chose one, now and in earlier versions.
const UNNAMED = [DEFAULTS.name, 'Đăng Khoa']
function readBase(): Base | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return typeof value?.uid === 'string' ? { uid: value.uid, shared: toShared(value.shared) } : null
  } catch {
    return null
  }
}
// Read together with the data of the visitor. Another tab may change both in storage later, and
// comparing its half with ours would look like something was removed.
let base = typeof window === 'undefined' ? null : readBase()
function keepBase(next: Base | null) {
  base = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Without storage every sign-in is a first one, which removes nothing.
  }
}
export const forgetBase = () => keepBase(null)

const local = () => toShared(userData())
function apply({ prefs, likes, saves }: Shared) {
  const user = userData()
  const own = user.saves.filter(isLocal)
  const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)
  const next = { prefs: { ...user.prefs, ...prefs }, likes: [...user.likes.filter(isLocal), ...likes], saves: [...own, ...saves] }
  for (const key of ['prefs', 'likes', 'saves'] as const) if (differs(next[key], user[key]) && !save(key, next[key] as never)) throw Error('The browser refused to store the data')
}

let owner: { uid: string; name: string } | null = null
let running: Promise<boolean> | null = null
let timer: ReturnType<typeof setTimeout> | undefined
export const isPending = () => !!owner && (base?.uid !== owner.uid || !same(base.shared, local()))

// Resolves to whether this device and the account agree now.
export async function syncNow(): Promise<boolean> {
  clearTimeout(timer)
  timer = undefined
  if (running) {
    await running
    return isPending() ? syncNow() : syncStore.get().state !== 'failed'
  }
  if (!owner) return false
  running = run(owner).finally(() => (running = null))
  return running
}
async function run({ uid, name }: { uid: string; name: string }) {
  syncStore.set({ ...syncStore.get(), state: 'busy' })
  try {
    const { exchange } = await import('./cloud.ts')
    const sent = local()
    const agreed = await exchange(uid, (remote) => {
      // Data of someone else who used this device stays out, apart from what was added since.
      if (base && base.uid !== uid) return merge(base.shared, sent, remote ?? toShared({ prefs: { name } }), false)
      const next = merge(base?.shared ?? null, sent, remote)
      return !remote && UNNAMED.includes(next.prefs.name) && name ? { ...next, prefs: { ...next.prefs, name: toShared({ prefs: { name } }).prefs.name } } : next
    })
    if (owner?.uid !== uid) return false
    // Something may have changed here while the request was on its way.
    const now = merge(sent, local(), agreed)
    keepBase({ uid, shared: agreed })
    apply(now)
    syncStore.set({ state: 'idle', time: Date.now() })
    return true
  } catch (error) {
    console.warn(error)
    if (owner?.uid === uid) syncStore.set({ ...syncStore.get(), state: 'failed' })
    return false
  }
}

let stop: (() => void) | undefined
export function startSync(uid: string, name: string) {
  if (owner?.uid === uid) return
  stopSync()
  owner = { uid, name }
  const abort = new AbortController()
  const { signal } = abort
  const unsubscribe = subscribeUserData(() => {
    clearTimeout(timer)
    timer = isPending() ? setTimeout(() => void syncNow(), 1500) : undefined
  })
  addEventListener('online', () => void syncNow(), { signal })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden ? timer !== undefined : Date.now() - syncStore.get().time > 60000) void syncNow()
  }, { signal })
  stop = () => {
    abort.abort()
    unsubscribe()
  }
  void syncNow()
}
export function stopSync() {
  stop?.()
  stop = undefined
  owner = null
  clearTimeout(timer)
  timer = undefined
  syncStore.set({ state: 'idle', time: 0 })
}
