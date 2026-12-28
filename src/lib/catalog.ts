import groups from '../data/categories.json'
import components from '../data/components.json'
import templates from '../data/templates.json'
import type { Card, Item, LibraryRecord } from './types.ts'

// Used by server components at build time. Pages in the browser use ./library.ts instead.
export const COMPONENTS = components as LibraryRecord[]
export const TEMPLATES = (templates as LibraryRecord[]).map((v): Item => ({ ...v, template: true }))
export const ALL: Item[] = [...COMPONENTS, ...TEMPLATES]
export const GROUPS = Object.entries(groups)
export const CATEGORIES = GROUPS.flatMap(([, names]) => names)

export const toCard = ({ id, name, category, author, description, tags, featured, likes, createdAt, template }: Item): Card => ({
  id, name, category, author, description, tags, featured, likes, createdAt, ...(template && { template }),
})
export function related(item: Item) {
  return ALL.filter((v) => v.id !== item.id && (v.category === item.category || v.tags.some((t) => item.tags.includes(t))))
    .sort((a, b) => Number(b.category === item.category) - Number(a.category === item.category))
    .slice(0, 4)
    .map(toCard)
}
