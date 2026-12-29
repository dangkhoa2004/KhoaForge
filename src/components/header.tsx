'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { whenIdle } from '../lib/device'
import { positionMark } from '../lib/motion/entry'
import { withoutSlash } from '../lib/routes'
import { initials, useUserData } from '../lib/user-data'
import { Icon } from './icon'
import { Link } from './link'
import { Logo } from './logo'
import { Notifications } from './notifications'
import { Search } from './search'

const LIBRARY = [['/components/', 'Components'], ['/templates/', 'Templates'], ['/themes/', 'Themes'], ['/icons/', 'Icons'], ['/badges/', 'Badges'], ['/generator/', 'Generator']] as const
const TOOLS = [['/inspector/', 'Design Inspector'], ['/ai/', 'KhoaForge AI']] as const
const EXPLORE = [['/', 'Trang chủ'], ...TOOLS, ['/help/', 'Trợ giúp']] as const
const MENU = [...LIBRARY, ...TOOLS, ['/', 'Trang chủ'], ['/bookmarks/', 'Đã lưu'], ['/settings/', 'Hồ sơ & cài đặt'], ['/help/', 'Trợ giúp']] as const

// The page a visitor is on, as the header names it: a single design belongs to its list.
function section(pathname: string) {
  const [, page = ''] = withoutSlash(pathname).split('/')
  return page === 'component' || page === 'local' ? 'components' : page === 'template' ? 'templates' : page
}
type Popup = 'explore' | 'menu' | null
type Panel = 'search' | 'bell' | null

export function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const page = section(pathname)
  const user = useUserData()
  const [popup, setPopup] = useState<Popup>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const [scrolled, setScrolled] = useState(false)
  const [shownPath, setShownPath] = useState(pathname)
  // A new page closes whatever was open.
  if (shownPath !== pathname) {
    setShownPath(pathname)
    setPopup(null)
    setPanel(null)
  }
  const trigger = useRef<HTMLButtonElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const explore = useRef<HTMLElement>(null)
  const menu = useRef<HTMLElement>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The main pages load ahead, but only once this one has had the connection for itself.
  useEffect(() => whenIdle(() => LIBRARY.forEach(([href]) => router.prefetch(href))), [router])
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 8)
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPopup(null)
        if (!document.querySelector('dialog[open]')) setPanel('search')
      }
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('keydown', onKey)
    }
  }, [])
  useEffect(() => {
    if (!popup) return
    const dismiss = (e: Event) => {
      if (!(e.target as Element).closest?.('.pop, [data-do=explore], [data-do=menu]')) setPopup(null)
    }
    // Clicks inside a preview never reach this document, but focus moving there does.
    const onBlur = () => document.activeElement?.tagName === 'IFRAME' && setPopup(null)
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      clearTimeout(hoverTimer.current)
      setPopup(null)
      ;(popup === 'explore' ? trigger : menuButton).current?.focus({ preventScroll: true })
    }
    document.addEventListener('click', dismiss)
    document.addEventListener('focusin', dismiss)
    addEventListener('blur', onBlur)
    addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', dismiss)
      document.removeEventListener('focusin', dismiss)
      removeEventListener('blur', onBlur)
      removeEventListener('keydown', onKey)
    }
  }, [popup])

  // Opens on click, or on hover with a mouse. The delay forgives a pointer that only passes by.
  const hover = {
    onPointerEnter: (e: PointerEvent) => later(e, 'explore', 60),
    onPointerLeave: (e: PointerEvent) => later(e, null, 160),
  }
  function later(e: PointerEvent, next: Popup, delay: number) {
    if (e.pointerType !== 'mouse' || document.querySelector('dialog[open]')) return
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setPopup(next), delay)
  }
  function toggle(which: 'explore' | 'menu', detail: number) {
    clearTimeout(hoverTimer.current)
    const open = popup !== which
    setPopup(open ? which : null)
    // A click without a pointer comes from the keyboard, which continues inside the menu.
    if (open && !detail) requestAnimationFrame(() => (which === 'explore' ? explore : menu).current?.querySelector('a')?.focus({ preventScroll: true }))
  }
  function onArrow(e: KeyboardEvent) {
    const links = [...explore.current!.querySelectorAll('a')]
    const at = links.indexOf(e.target as HTMLAnchorElement)
    const next = ({ ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 } as Record<string, number>)[e.key]
    if (next === undefined) return
    e.preventDefault()
    clearTimeout(hoverTimer.current)
    setPopup('explore')
    requestAnimationFrame(() => links.at(next % links.length)?.focus())
  }
  const mark = (e: { target: EventTarget; currentTarget: Element }) => {
    const link = (e.target as Element).closest<HTMLElement>('a')
    if (link) positionMark(e.currentTarget, link)
  }
  const current = (href: string) => (withoutSlash(href) === '/' + page ? 'page' : undefined)
  const links = (list: readonly (readonly [string, string])[]) =>
    list.map(([href, name]) => (
      <Link href={href} aria-current={current(href)} key={href} onClick={() => setPopup(null)}>
        {name}
      </Link>
    ))
  const unread = user.notes.filter((n) => !n.read).length
  const badge = initials(user.prefs.name)
  return (
    <header className={'sticky top-0 z-40 border-b border-line' + (scrolled ? ' scrolled' : '')}>
      <div className="bar flex items-center">
        <Logo current={page === ''} />
        <WideNav page={page}>
          <button
            type="button"
            className="flex items-center gap-1"
            ref={trigger}
            data-do="explore"
            aria-expanded={popup === 'explore'}
            aria-current={['', 'ai', 'inspector', 'help'].includes(page) ? 'page' : undefined}
            onClick={(e) => toggle('explore', e.detail)}
            onKeyDown={onArrow}
            {...hover}
          >
            Explore
            <Icon name="down" size={15} />
          </button>
          {links(LIBRARY)}
        </WideNav>
        <div className="actions flex items-center">
          <button type="button" className="find" data-do="search" aria-label="Tìm kiếm… Ctrl K" aria-keyshortcuts="Control+k Meta+k" onClick={() => setPanel('search')}>
            <Icon name="search" lively />
            <span>Tìm kiếm…</span>
            <kbd>Ctrl K</kbd>
          </button>
          <span id="lampSlot" aria-hidden="true" />
          <Link href="/bookmarks/" className="ib" aria-label="Đã lưu" aria-current={current('/bookmarks')}>
            <Icon name="bookmark" lively />
            <sup id="saved-count">{user.saves.length || ''}</sup>
          </Link>
          <button type="button" className="ib" data-do="bell" aria-label="Thông báo" onClick={() => setPanel('bell')}>
            <Icon name="bell" lively />
            <sup id="unread">{unread || ''}</sup>
          </button>
          <Link href="/settings/" className="avatar" aria-label={badge + ' · Hồ sơ và cài đặt'} title="Hồ sơ và cài đặt" aria-current={current('/settings')}>
            {badge}
          </Link>
          <button type="button" className="ib compact" ref={menuButton} data-do="menu" aria-expanded={popup === 'menu'} aria-label="Menu" onClick={(e) => toggle('menu', e.detail)}>
            <Icon name="menu" size={22} lively />
          </button>
        </div>
        <nav className="pop step" id="explore" aria-label="Khám phá" ref={explore} hidden={popup !== 'explore'} onKeyDown={onArrow} onPointerOver={mark} onFocus={mark} {...hover}>
          <i className="thumb" />
          {links(EXPLORE)}
        </nav>
        <nav className="pop step" id="menu" aria-label="Menu di động" ref={menu} hidden={popup !== 'menu'} onPointerOver={mark} onFocus={mark}>
          <i className="thumb" />
          {links(MENU)}
        </nav>
      </div>
      {panel === 'search' && <Search onClose={() => setPanel(null)} />}
      {panel === 'bell' && <Notifications onClose={() => setPanel(null)} />}
    </header>
  )
}

// The main links, with a line that slides to the current page.
function WideNav({ page, children }: { page: string; children: React.ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = nav.current!
    const move = () => {
      const active = el.querySelector<HTMLElement>('[aria-current=page]')
      el.style.setProperty('--visible', active ? '1' : '0')
      if (!active) return
      el.style.setProperty('--left', active.offsetLeft + 'px')
      el.style.setProperty('--length', active.offsetWidth + 'px')
    }
    move()
    const sizes = new ResizeObserver(move)
    for (const part of [el, ...el.children]) sizes.observe(part)
    return () => sizes.disconnect()
  }, [page])
  return (
    <nav aria-label="Chính" className="wide flex items-center" ref={nav}>
      {children}
    </nav>
  )
}
