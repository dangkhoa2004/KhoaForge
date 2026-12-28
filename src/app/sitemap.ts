import type { MetadataRoute } from 'next'
import { ALL, CATEGORIES } from '../lib/catalog'
import { categoryPath, itemPath } from '../lib/routes'
import { pageURL } from '../lib/site'

export const dynamic = 'force-static'
const PAGES = ['/', '/components/', '/templates/', '/themes/', '/icons/', '/badges/', '/generator/', '/inspector/', '/ai/', '/help/', '/privacy/', '/terms/', '/licenses/']
export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...CATEGORIES.map(categoryPath), ...ALL.map(itemPath)].map((path) => ({ url: pageURL(path) }))
}
