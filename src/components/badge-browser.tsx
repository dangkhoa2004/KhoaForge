'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import data from '../data/badges.json'
import { badgeURL } from '../lib/badge'
import { copy } from '../lib/feedback'
import { norm } from '../lib/text'
import type { BadgeRow } from '../lib/types'
import { useAddress } from '../lib/use-address'
import { Entered } from './entered'
import { Icon } from './icon'

const BADGES = data as BadgeRow[]
const PAGE_SIZE = 12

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
        page={Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1)}
        change={(q, page) => write({ q: q.trim(), page: page > 1 ? String(page) : '' })}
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
  const pages = Math.ceil(found.length / PAGE_SIZE)
  const page = Math.min(wanted, pages || 1)
  return (
    <>
      <div className="filters mb-5">
        <input type="search" aria-label="Tìm badge" placeholder="Tìm badge theo tên…" value={text} onChange={(e) => type(e.target.value)} />
        <span role="status" className="text-ink2" id="badge-count">
          {found.length ? found.length + ' badge' : 'Không tìm thấy badge.'}
        </span>
        <div className="flex gap-2 items-center">
          <button type="button" className="chip" disabled={waiting || page === 1} onClick={() => change(query, page - 1)}>
            Trước
          </button>
          <span className="tabular-nums" id="badge-page">
            {pages > 0 && `${page} / ${pages}`}
          </span>
          <button type="button" className="chip" disabled={waiting || page >= pages} onClick={() => change(query, page + 1)}>
            Sau
          </button>
        </div>
      </div>
      <div id="badges" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((badge) => (
          <Badge badge={badge} key={badge[0]} />
        ))}
      </div>
    </>
  )
}
function Badge({ badge: [name, ...parts] }: { badge: BadgeRow }) {
  const [failed, setFailed] = useState(false)
  const src = badgeURL(...parts)
  return (
    <button
      type="button"
      className="box !p-3 text-left hover:border-tone transition-colors"
      aria-label={name + ' · Sao chép Markdown'}
      onClick={() => copy(`![${name}](${src})`, 'Đã sao chép ' + name)}
    >
      <span className="flex items-center justify-center rounded-xl bg-stage h-24 px-3">
        {failed ? (
          'Không tải được ảnh'
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- the badge service sends small SVG files
          <img alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="max-w-full" src={src} onError={() => setFailed(true)} />
        )}
      </span>
      <span className="flex items-center justify-between gap-2 px-2 pt-4 pb-1 text-sm font-medium">
        {name}
        <Icon name="copy" size={17} />
      </span>
    </button>
  )
}
