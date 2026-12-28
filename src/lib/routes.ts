import { slug } from './text.ts'
import type { Card } from './types.ts'

// The folder that the site is served from, for example /KhoaForge. next/link adds it by itself.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export const isLocal = (id: string) => id.startsWith('local-')
// Designs that only exist in this browser have no page of their own on the server.
export const itemPath = ({ id, template }: Pick<Card, 'id' | 'template'>) =>
  isLocal(id) ? `/local/?id=${id}` : `/${template ? 'template' : 'component'}/${id}/`
export const categoryPath = (category: string) => `/components/${slug(category)}/`
export const withoutSlash = (path: string) => path.replace(/\/+$/, '') || '/'

// Addresses of the version before Next.js looked like #/component/some-id?query.
export function fromHash(hash: string) {
  if (!hash.startsWith('#/')) return null
  const [path, query] = hash.slice(2).split('?')
  const [page, id] = path.split('/')
  if (page === 'component' && id && isLocal(id)) return `/local/?id=${id}`
  // A shared Generator configuration stays behind the #, which browsers never send to the server.
  return `/${path ? path.replace(/\/+$/, '') + '/' : ''}${query ? (page === 'generator' ? '#' : '?') + query : ''}`
}
