import { SCHEMA } from './share.js'
import { validate } from './validate.js'

const KEY = 'khoaforge:generator'
// Storage may be blocked or full. The Generator then works without remembering anything.
export function load(storage) {
  try {
    storage ??= globalThis.localStorage
    const saved = JSON.parse(storage.getItem(KEY))
    if (saved?.schema !== SCHEMA) return null
    // Half-typed text is worth restoring, so field errors do not discard the configuration.
    const { config } = validate(saved.config)
    return config && { ...config, name: String(saved.config.name ?? '').slice(0, 100) }
  } catch {
    return null
  }
}
export function store(config, storage) {
  try {
    storage ??= globalThis.localStorage
    storage.setItem(KEY, JSON.stringify({ schema: SCHEMA, config }))
    return true
  } catch {
    return false
  }
}
export function clear(storage) {
  try {
    storage ??= globalThis.localStorage
    storage.removeItem(KEY)
  } catch {}
}
