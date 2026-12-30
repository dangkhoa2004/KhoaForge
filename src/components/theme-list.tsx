'use client'
import { Suspense } from 'react'
import type { SiteTheme } from '../lib/types'
import { useAddress } from '../lib/use-address'
import { Entered } from './entered'
import { Paged, pageOf, readPage, writePage } from './pager'
import { ThemeCards } from './theme-cards'

export function ThemeList({ themes }: { themes: SiteTheme[] }) {
  return (
    <Suspense fallback={<List themes={themes} page={1} onPage={() => {}} />}>
      <LinkedList themes={themes} />
    </Suspense>
  )
}
function LinkedList({ themes }: { themes: SiteTheme[] }) {
  const { params, write } = useAddress()
  return (
    <>
      <List themes={themes} page={readPage(params)} onPage={(page) => write({ page: writePage(page) })} />
      <Entered />
    </>
  )
}
function List({ themes, page: wanted, onPage }: { themes: SiteTheme[]; page: number; onPage: (page: number) => void }) {
  const { page, pages, items } = pageOf(themes, wanted)
  return (
    <Paged page={page} pages={pages} onPage={onPage} status={<p className="text-sm text-ink2">{themes.length} theme</p>}>
      <ThemeCards themes={items} heading="h2" />
    </Paged>
  )
}
