import type { Config } from '../types.ts'
import { SCHEMA } from './share.ts'
import { validate } from './validate.ts'

const KEY = 'khoaforge:generator'
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export interface Loaded {
  config: Config
  // The saved project that the configuration belongs to.
  project: string | null
  // The stored text, when its pictures still have to come from lib/projects.ts.
  waiting: unknown
}

// Half-typed text is worth restoring, so field errors do not discard the configuration.
export function revive(raw: unknown): Config | null {
  const { config } = validate(raw)
  return config && { ...config, name: String((raw as { name?: unknown }).name ?? '').slice(0, 100) }
}
// Storage may be blocked or full. The Generator then works without remembering anything.
export function load(storage?: Store): Loaded | null {
  try {
    storage ??= globalThis.localStorage
    const saved = JSON.parse(storage.getItem(KEY) ?? 'null')
    if (saved?.schema !== SCHEMA) return null
    const config = revive(saved.config)
    return config && { config, project: typeof saved.project === 'string' ? saved.project : null, waiting: saved.pictures === true ? saved.config : null }
  } catch {
    return null
  }
}
export function store({ images, ...config }: Config, project: string | null = null, storage?: Store) {
  try {
    storage ??= globalThis.localStorage
    storage.setItem(KEY, JSON.stringify({ schema: SCHEMA, config, project, ...(Object.keys(images).length && { pictures: true }) }))
    return true
  } catch {
    return false
  }
}

// ----- Files -----
const TYPE = 'khoaforge-project'
export const toFile = (title: string, config: Config) => JSON.stringify({ type: TYPE, schema: SCHEMA, title, config }, null, 1)
export function fromFile(text: string): { title: string; config: Config } | null {
  try {
    const data = JSON.parse(text)
    if (data?.type !== TYPE || data.schema !== SCHEMA) return null
    const config = revive(data.config)
    return config && { title: String(data.title ?? '').trim().slice(0, 80) || config.name, config }
  } catch {
    return null
  }
}
