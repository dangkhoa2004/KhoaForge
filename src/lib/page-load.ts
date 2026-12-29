import { BASE, withoutSlash } from './routes.ts'
import { createStore } from './store.ts'

// The page that a click asked for and that has not arrived. A static export has no loading.tsx, so
// the site shows the shape of the next page by itself.
export const pageLoad = createStore<{ path: string; from: string; title?: string } | null>(null)

const here = () => withoutSlash(location.pathname.slice(BASE.length))
// The title is what the visitor already read on the link.
export function startPageLoad(href: string, title?: string) {
  const path = withoutSlash(href.split(/[?#]/)[0])
  const from = here()
  pageLoad.set(path === from ? null : { path, from, title })
}
export const endPageLoad = () => pageLoad.set(null)
// The router takes over a click on a link by preventing what the browser would do.
export function onLinkClick(event: MouseEvent) {
  const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]')
  if (!link || !event.defaultPrevented || link.origin !== location.origin || !link.pathname.startsWith(BASE + '/')) return
  startPageLoad(link.pathname.slice(BASE.length), link.closest('.tile')?.querySelector('a.truncate')?.textContent)
}
