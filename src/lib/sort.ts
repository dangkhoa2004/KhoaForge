import type { Card } from './types.ts'

export const newest = (a: Card, b: Card) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
export const popular = (a: Card, b: Card) => b.likes - a.likes
export const byName = (a: Card, b: Card) => a.name.localeCompare(b.name)
