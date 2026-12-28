'use client'
import { useSearchParams } from 'next/navigation'
import { useLibrary } from '../lib/library'
import type { Card } from '../lib/types'
import { useUserData } from '../lib/user-data'
import { Detail } from './detail'
import { NotFound } from './not-found'

// A design that was saved in this browser by an earlier version of the site.
export function OwnDetail() {
  const id = useSearchParams().get('id')
  const { items } = useUserData()
  const library = useLibrary()
  const item = items.find((v) => v.id === id)
  if (!item) return <NotFound />
  const similar = (v: Card) => v.id !== id && (v.category === item.category || v.tags.some((t) => item.tags.includes(t)))
  const related = [...items, ...(library?.values() ?? [])]
    .filter(similar)
    .sort((a, b) => Number(b.category === item.category) - Number(a.category === item.category))
  return <Detail item={item} related={related.slice(0, 4)} key={id} />
}
