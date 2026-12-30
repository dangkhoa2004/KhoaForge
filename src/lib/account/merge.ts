import { cleanPrefs, strings, type Prefs } from '../user-data.ts'
import { isLocal } from '../routes.ts'

// What an account keeps. "lite" stays behind, because it depends on the speed of the device.
export type SharedPrefs = Omit<Prefs, 'lite'>
export interface Shared {
  prefs: SharedPrefs
  likes: string[]
  saves: string[]
}
// firestore.rules refuses longer lists.
export const LIST_LIMIT = 1000

const list = (value: unknown) => [...new Set(strings(value))].filter((id) => !isLocal(id) && id.length <= 100).slice(0, LIST_LIMIT)
// Brings data from the server or from storage into its expected form.
export function toShared(value: unknown): Shared {
  const given = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const { name, role, bio, theme, size, reduce } = cleanPrefs(given.prefs)
  return {
    prefs: { name, role: role.slice(0, 60), bio: bio.slice(0, 200), theme: theme.slice(0, 60), size, reduce },
    likes: list(given.likes),
    saves: list(given.saves),
  }
}
export const same = (a: Shared, b: Shared) => JSON.stringify(a) === JSON.stringify(b)

// Applies to `remote` what changed on this device since `base`, the last state both agreed on.
export function merge(base: Shared | null, local: Shared, remote: Shared | null, removals = true): Shared {
  if (!remote) return local
  const lists = (key: 'likes' | 'saves') => {
    const before = new Set(base?.[key])
    const now = new Set(local[key])
    const kept = remote[key].filter((id) => !removals || now.has(id) || !before.has(id))
    return [...new Set([...kept, ...local[key].filter((id) => !before.has(id))])].slice(0, LIST_LIMIT)
  }
  const prefs = { ...remote.prefs }
  // On the first visit with an account there is nothing to compare with, and the account decides.
  if (base) for (const key of Object.keys(prefs) as (keyof SharedPrefs)[]) if (local.prefs[key] !== base.prefs[key]) Object.assign(prefs, { [key]: local.prefs[key] })
  return { prefs, likes: lists('likes'), saves: lists('saves') }
}
