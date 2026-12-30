'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import data from '../data/badges.json'
import { badgeURL } from '../lib/badge'
import { copy } from '../lib/feedback'
import { norm } from '../lib/text'
import type { BadgeRow } from '../lib/types'
import { useAddress } from '../lib/use-address'
import { BadgeImage } from './badge-image'
import { Entered } from './entered'
import { Icon } from './icon'
import { Pager, pageOf, readPage, writePage } from './pager'

const BADGES = data as BadgeRow[]

export function BadgeBrowser() {
  return (
    <Suspense fallback={<Browser query="" page={1} change={() => {}} />}>
      <LinkedBrowser />
    </Suspense>
  )
}
function LinkedBrowser() {
  const { params, write } = useAddress()
  return (
    <>
      <Browser
        query={params.get('q') ?? ''}
        page={readPage(params)}
        change={(q, page) => write({ q: q.trim(), page: writePage(page) })}
      />
      <Entered />
    </>
  )
}
interface BrowserProps {
  query: string
  page: number
  change: (query: string, page: number) => void
}
function Browser({ query, page: wanted, change }: BrowserProps) {
  // The images come from another server, so the search waits until typing pauses.
  const [text, setText] = useState(query)
  const [seen, setSeen] = useState(query)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  if (seen !== query) {
    setSeen(query)
    if (query !== text.trim()) setText(query)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  function type(value: string) {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => change(value, 1), 150)
  }
  const waiting = text.trim() !== query
  const found = BADGES.filter(([name]) => norm(name).includes(norm(query)))
  const { page, pages, items } = pageOf(found, wanted)
  return (
    <>
      <div className="filters mb-5">
        <input type="search" aria-label="Tìm badge" placeholder="Tìm badge theo tên…" value={text} onChange={(e) => type(e.target.value)} />
        <span role="status" className="text-ink2" id="badge-count">
          {found.length ? found.length + ' badge' : 'Không tìm thấy badge.'}
        </span>
        <Pager id="badge-page" page={page} pages={pages} disabled={waiting} onPage={(next) => change(query, next)} />
      </div>
      <div id="badges" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((badge) => (
          <Badge badge={badge} key={badge[0]} />
        ))}
      </div>
    </>
  )
}
function Badge({ badge: [name, ...parts] }: { badge: BadgeRow }) {
  const src = badgeURL(...parts)
  return (
    <button
      type="button"
      className="box !p-3 text-left hover:border-tone transition-colors"
      aria-label={name + ' · Sao chép Markdown'}
      onClick={() => copy(`![${name}](${src})`, 'Đã sao chép ' + name)}
    >
      <span className="flex items-center justify-center rounded-xl bg-stage h-24 px-3">
        <BadgeImage alt="" src={src} />
      </span>
      <span className="flex items-center justify-between gap-2 px-2 pt-4 pb-1 text-sm font-medium">
        {name}
        <Icon name="copy" size={17} />
      </span>
    </button>
  )
}
