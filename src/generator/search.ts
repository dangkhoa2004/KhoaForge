import { norm } from '../lib/text.ts'
import { COMPONENTS, ICONS, TEMPLATES } from './catalog/library.ts'
import type { Kind, LibraryItem } from './types.ts'

export const ITEMS: Record<Kind, LibraryItem[]> = { template: Object.values(TEMPLATES), component: Object.values(COMPONENTS) }
export const itemOf = (id: string): LibraryItem | undefined => TEMPLATES[id] ?? COMPONENTS[id]

function matcher(query: string, separator = /[\s-]+/) {
  const words = norm(query).trim().split(separator).filter(Boolean)
  return (text: string) => words.every((word) => norm(text).includes(word))
}
export interface Filter {
  query: string
  category: string
  // The IDs that may be listed, or nothing for all of them.
  only?: string[]
}
export function findItems(kind: Kind, { query, category, only }: Filter) {
  const fits = matcher(query)
  return ITEMS[kind].filter((x) => (!category || x.category === category) && (!only || only.includes(x.id)) && fits(`${x.name} ${x.category} ${x.id} ${x.tags.join(' ')}`))
}
// Exact names come first, then names that start with the search.
export function findIcons({ query, category }: Filter) {
  const fits = matcher(query)
  const list = ICONS.filter((x) => (!category || x.category === category) && fits(`${x.name} ${x.category}`))
  const word = norm(query).trim()
  const rank = (name: string) => (name === word ? 0 : name.startsWith(word) ? 1 : 2)
  return word ? list.sort((a, b) => rank(a.name) - rank(b.name)) : list
}
export const matchesWords = (query: string, text: string) => matcher(query, /\s+/)(text)
export const groupsOf = (list: { category: string }[]) => [...new Set(list.map((x) => x.category))].sort()

// Adds or removes an ID. Without `on` it switches.
export const toggle = (list: string[], id: string, on = !list.includes(id)) => (on ? [...list.filter((x) => x !== id), id] : list.filter((x) => x !== id))
