import type { Config } from '../types.ts'
import { SCHEMA } from './share.ts'
import { validate } from './validate.ts'

const KEY = 'khoaforge:generator'
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

// Storage may be blocked or full. The Generator then works without remembering anything.
export function load(storage?: Store): Config | null {
  try {
    storage ??= globalThis.localStorage
    const saved = JSON.parse(storage.getItem(KEY) ?? 'null')
    if (saved?.schema !== SCHEMA) return null
    // Half-typed text is worth restoring, so field errors do not discard the configuration.
    const { config } = validate(saved.config)
    return config && { ...config, name: String(saved.config.name ?? '').slice(0, 100) }
  } catch {
    return null
  }
}
export function store(config: Config, storage?: Store) {
  try {
    storage ??= globalThis.localStorage
    storage.setItem(KEY, JSON.stringify({ schema: SCHEMA, config }))
    return true
  } catch {
    return false
  }
}
export function clear(storage?: Store) {
  try {
    storage ??= globalThis.localStorage
    storage.removeItem(KEY)
  } catch {}
}
