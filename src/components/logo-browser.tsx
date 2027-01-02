'use client'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { copy, toast } from '../lib/feedback'
import {
  DEV_CATEGORIES,
  FLAG_GROUPS,
  LOGO_TABS,
  LOGOS_COUNTS,
  TAB_LABELS,
  VARIANT_OPTIONS,
  fetchSvg,
  htmlImg,
  logoURL,
  pickVariant,
  svgToJsx,
  type BankLogo,
  type BrandLogo,
  type DevLogo,
  type FlagLogo,
  type LogoTab,
} from '../lib/logos'
import { norm } from '../lib/text'
import { useAddress } from '../lib/use-address'
import { Entered } from './entered'
import { Icon } from './icon'
import { Paged, pageOf, readPage, writePage } from './pager'
import { Select, toOptions, type Option } from './select'

const PAGE_SIZE = 40

type SvgFormat = 'svg' | 'jsx' | 'html' | 'url'
type PngFormat = 'url' | 'html' | 'md'
type Surface = 'auto' | 'light' | 'dark'

const SVG_FORMATS: Option[] = [
  ['svg', 'Copy mã SVG'],
  ['jsx', 'Copy React JSX'],
  ['html', 'Copy thẻ <img>'],
  ['url', 'Copy URL CDN'],
]
const PNG_FORMATS: Option[] = [
  ['url', 'Copy URL CDN'],
  ['html', 'Copy thẻ <img>'],
  ['md', 'Copy Markdown'],
]
const SURFACES: Option[] = [
  ['auto', 'Nền tự động'],
  ['light', 'Nền sáng'],
  ['dark', 'Nền tối'],
]

interface LoadedData {
  brands?: BrandLogo[]
  banks?: BankLogo[]
  dev?: DevLogo[]
  flags?: FlagLogo[]
}
const cache: LoadedData = {}

async function loadTab(tab: LogoTab): Promise<void> {
  if (cache[tab]) return
  if (tab === 'brands') cache.brands = (await import('../data/logos/brands.json')).default as BrandLogo[]
  else if (tab === 'banks') cache.banks = (await import('../data/logos/banks.json')).default as BankLogo[]
  else if (tab === 'dev') cache.dev = (await import('../data/logos/dev.json')).default as DevLogo[]
  else cache.flags = (await import('../data/logos/flags.json')).default as FlagLogo[]
}

const isTab = (value: string | null): value is LogoTab => LOGO_TABS.includes(value as LogoTab)

export function LogoBrowser() {
  return (
    <Suspense fallback={<Browser tab="brands" query="" group="" variant="" page={1} change={() => {}} />}>
      <LinkedBrowser />
    </Suspense>
  )
}

function LinkedBrowser() {
  const { params, write } = useAddress()
  const rawTab = params.get('tab')
  const tab: LogoTab = isTab(rawTab) ? rawTab : 'brands'
  return (
    <>
      <Browser
        tab={tab}
        query={params.get('q') ?? ''}
        group={params.get('group') ?? ''}
        variant={params.get('variant') ?? ''}
        page={readPage(params)}
        change={(next) =>
          write({
            tab: next.tab === 'brands' ? '' : next.tab,
            q: next.query.trim(),
            group: next.group,
            variant: next.variant,
            page: writePage(next.page),
          })
        }
      />
      <Entered />
    </>
  )
}

interface State {
  tab: LogoTab
  query: string
  group: string
  variant: string
  page: number
}
interface BrowserProps extends State {
  change: (next: State) => void
}

interface DisplayItem {
  id: string
  name: string
  subtitle: string
  file: string
  isSvg: boolean
  badge?: { label: string; copyValue: string; copyTitle: string }
  bg?: string
}

function Browser({ tab, query, group, variant, page: wanted, change }: BrowserProps) {
  const [text, setText] = useState(query)
  const [seen, setSeen] = useState(query)
  const [svgFormat, setSvgFormat] = useState<SvgFormat>('svg')
  const [pngFormat, setPngFormat] = useState<PngFormat>('url')
  const [surface, setSurface] = useState<Surface>('auto')
  const [tick, setTick] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  if (seen !== query) {
    setSeen(query)
    if (query !== text.trim()) setText(query)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    let active = true
    if (!cache[tab]) {
      void loadTab(tab).then(() => {
        if (active) setTick((n) => n + 1)
      })
    }
    return () => {
      active = false
    }
  }, [tab])

  function type(value: string) {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => change({ tab, query: value, group, variant, page: 1 }), 150)
  }

  const loaded = Boolean(cache[tab])
  const variantOptions = tab === 'brands' ? [] : VARIANT_OPTIONS[tab]
  const activeVariant = variantOptions.some(([id]) => id === variant) ? variant : (variantOptions[0]?.[0] ?? '')

  const groupOptions = useMemo<Option[]>(() => {
    void tick
    if (tab === 'brands' && cache.brands) {
      const cats = [...new Set(cache.brands.map((b) => b.category))].sort((a, b) => a.localeCompare(b))
      return [['', 'Tất cả danh mục'], ...toOptions(cats)]
    }
    if (tab === 'dev') {
      return [['', 'Tất cả danh mục'], ...DEV_CATEGORIES.map((c): Option => [c.slug, c.name])]
    }
    if (tab === 'flags') {
      return [['', 'Tất cả khu vực'], ...Object.entries(FLAG_GROUPS)]
    }
    return []
  }, [tab, tick])

  const activeGroup = groupOptions.some(([id]) => id === group) ? group : ''

  const matched = useMemo<DisplayItem[]>(() => {
    void tick
    const q = norm(query)
    if (tab === 'brands') {
      const list = cache.brands ?? []
      return list
        .filter((b) => {
          if (activeGroup && b.category !== activeGroup) return false
          if (!q) return true
          return norm(`${b.name} ${b.id} ${b.category} ${(b.aliases ?? []).join(' ')}`).includes(q)
        })
        .map((b) => ({
          id: b.id,
          name: b.name,
          subtitle: b.category,
          file: b.file,
          isSvg: false,
          bg: b.bg,
        }))
    }
    if (tab === 'banks') {
      const list = cache.banks ?? []
      return list
        .filter((b) => {
          if (!q) return true
          return norm(`${b.name} ${b.fullName} ${b.id} ${b.bin ?? ''} ${(b.aliases ?? []).join(' ')}`).includes(q)
        })
        .map((b) => {
          const [, file] = pickVariant(b.files, activeVariant)
          return {
            id: b.id,
            name: b.name,
            subtitle: b.fullName,
            file,
            isSvg: true,
            badge: b.bin ? { label: `BIN ${b.bin}`, copyValue: b.bin, copyTitle: `Đã sao chép mã BIN ${b.bin}` } : undefined,
          }
        })
    }
    if (tab === 'dev') {
      const list = cache.dev ?? []
      return list
        .filter((t) => {
          if (activeGroup && !t.categories.includes(activeGroup)) return false
          if (!q) return true
          return norm(`${t.name} ${t.id} ${t.categories.join(' ')} ${(t.aliases ?? []).join(' ')}`).includes(q)
        })
        .map((t) => {
          const [, file] = pickVariant(t.files, activeVariant)
          const firstCat = DEV_CATEGORIES.find((c) => c.slug === t.categories[0])?.name ?? t.categories[0] ?? ''
          return {
            id: t.id,
            name: t.name,
            subtitle: firstCat,
            file,
            isSvg: true,
          }
        })
    }
    const list = cache.flags ?? []
    return list
      .filter((f) => {
        if (activeGroup && f.group !== activeGroup) return false
        if (!q) return true
        return norm(`${f.vi} ${f.name} ${f.code} ${f.alpha3 ?? ''}`).includes(q)
      })
      .map((f) => {
        const [, file] = pickVariant(f.files, activeVariant)
        return {
          id: f.id,
          name: f.vi,
          subtitle: f.vi === f.name ? f.code.toUpperCase() : `${f.name} · ${f.code.toUpperCase()}`,
          file,
          isSvg: true,
          badge: f.emoji ? { label: f.emoji, copyValue: f.emoji, copyTitle: `Đã sao chép cờ ${f.vi}` } : undefined,
        }
      })
  }, [tab, query, activeGroup, activeVariant, tick])

  const { page, pages, items } = pageOf(matched, wanted, PAGE_SIZE)
  const waiting = text.trim() !== query

  async function handleCopy(item: DisplayItem) {
    if (!item.isSvg) {
      const url = logoURL(item.file)
      const content = pngFormat === 'url' ? url : pngFormat === 'html' ? htmlImg(item.file, item.name) : `![${item.name}](${url})`
      await copy(content, `Đã sao chép ${item.name}`)
      return
    }
    if (svgFormat === 'url') {
      await copy(logoURL(item.file), `Đã sao chép URL ${item.name}`)
      return
    }
    if (svgFormat === 'html') {
      await copy(htmlImg(item.file, item.name), `Đã sao chép HTML ${item.name}`)
      return
    }
    setBusyId(item.id)
    try {
      const svg = await fetchSvg(item.file)
      const out = svgFormat === 'jsx' ? svgToJsx(svg, item.id) : svg
      await copy(out, `Đã sao chép ${svgFormat === 'jsx' ? 'JSX' : 'SVG'} ${item.name}`)
    } catch {
      toast('Không tải được tệp SVG. Kiểm tra kết nối mạng và thử lại.')
    } finally {
      setBusyId(null)
    }
  }

  const stageBg =
    surface === 'light'
      ? 'bg-white text-black'
      : surface === 'dark'
        ? 'bg-[#111214] text-white'
        : 'bg-stage'

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Bộ sưu tập logo">
        {LOGO_TABS.map((id) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              className={'chip' + (active ? ' !border-tone !text-ink font-medium' : '')}
              data-tab={id}
              onClick={() => change({ tab: id, query: '', group: '', variant: '', page: 1 })}
            >
              {TAB_LABELS[id]} <small className="text-ink2 ml-1 tabular-nums">{LOGOS_COUNTS[id].toLocaleString('vi-VN')}</small>
            </button>
          )
        })}
      </div>

      <div className="filters box">
        <input
          type="search"
          aria-label="Tìm logo"
          placeholder={
            tab === 'banks'
              ? 'Tìm ngân hàng theo tên, viết tắt hoặc mã BIN…'
              : tab === 'flags'
                ? 'Tìm quốc gia theo tên hoặc mã ISO (VN, US, JP)…'
                : `Tìm trong ${LOGOS_COUNTS[tab].toLocaleString('vi-VN')} ${TAB_LABELS[tab].toLowerCase()}…`
          }
          value={text}
          onChange={(e) => type(e.target.value)}
        />
        {groupOptions.length > 0 && (
          <Select
            label="Danh mục"
            value={activeGroup}
            options={groupOptions}
            onChange={(next) => change({ tab, query, group: next, variant: activeVariant, page: 1 })}
          />
        )}
        {variantOptions.length > 0 && (
          <Select
            label="Biến thể"
            value={activeVariant}
            options={variantOptions}
            onChange={(next) => change({ tab, query, group: activeGroup, variant: next, page: 1 })}
          />
        )}
        {tab === 'brands' ? (
          <Select label="Định dạng sao chép" value={pngFormat} options={PNG_FORMATS} onChange={(v) => setPngFormat(v as PngFormat)} />
        ) : (
          <Select label="Định dạng sao chép" value={svgFormat} options={SVG_FORMATS} onChange={(v) => setSvgFormat(v as SvgFormat)} />
        )}
        <Select label="Nền xem trước" value={surface} options={SURFACES} onChange={(v) => setSurface(v as Surface)} />
      </div>

      {!loaded ? (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 mt-5" aria-busy="true">
          {Array.from({ length: 15 }, (_, i) => (
            <div key={i} className="box !p-3">
              <div className="bone h-24 rounded-xl" />
              <div className="bone h-4 w-2/3 mt-3 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <Paged
          id="logo-page"
          page={page}
          pages={pages}
          disabled={waiting}
          onPage={(next) => change({ tab, query, group: activeGroup, variant: activeVariant, page: next })}
          status={
            <p id="logo-count" role="status" className="text-sm text-ink2">
              {matched.length ? `${matched.length.toLocaleString('vi-VN')} logo` : 'Không tìm thấy logo phù hợp.'}
            </p>
          }
        >
          <div id="logos" className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((item) => (
              <div key={item.id} className="box !p-3 flex flex-col gap-2 hover:border-tone transition-colors">
                <button
                  type="button"
                  className="text-left flex flex-col gap-3 grow"
                  disabled={busyId === item.id}
                  aria-label={`${item.name} · Sao chép`}
                  onClick={() => void handleCopy(item)}
                >
                  <span
                    className={`flex items-center justify-center rounded-xl h-24 px-4 py-3 overflow-hidden ${stageBg}`}
                    style={surface === 'auto' && !item.isSvg && item.bg ? { background: item.bg } : undefined}
                  >
                    <LogoImage src={logoURL(item.file)} alt={item.name} round={activeVariant === 'round'} />
                  </span>
                  <span className="flex items-start justify-between gap-2 px-1">
                    <span className="min-w-0">
                      <span className="block text-sm font-medium truncate">{item.name}</span>
                      <span className="block text-xs text-ink2 truncate mt-0.5">{item.subtitle}</span>
                    </span>
                    <span className="shrink-0 mt-0.5 text-ink2">
                      <Icon name="copy" size={16} />
                    </span>
                  </span>
                </button>
                {item.badge && (
                  <div className="px-1 pt-1 border-t border-line flex items-center justify-between gap-2">
                    <button
                      type="button"
                      className="text-xs text-ink2 hover:text-ink transition-colors tabular-nums"
                      onClick={() => void copy(item.badge!.copyValue, item.badge!.copyTitle)}
                    >
                      {item.badge.label}
                    </button>
                    <a
                      href={logoURL(item.file)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-ink2 hover:text-ink transition-colors"
                      aria-label={`Mở tệp gốc của ${item.name}`}
                    >
                      Mở tệp
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Paged>
      )}
    </>
  )
}

function LogoImage({ src, alt, round }: { src: string; alt: string; round: boolean }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [prevSrc, setPrevSrc] = useState(src)
  if (prevSrc !== src) {
    setPrevSrc(src)
    setState('loading')
  }
  if (state === 'failed') return <span className="text-xs text-ink2 text-center">{alt}</span>
  return (
    // eslint-disable-next-line @next/next/no-img-element -- external SVG/PNG assets served from jsDelivr CDN
    <img
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      alt=""
      src={src}
      className={
        'max-h-14 max-w-full object-contain' +
        (round ? ' rounded-full' : '') +
        (state === 'loading' ? ' bone w-12 h-12 rounded-lg' : '')
      }
      ref={(image) => {
        if (image?.complete && state === 'loading') setState(image.naturalWidth ? 'ready' : 'failed')
      }}
      onLoad={() => setState('ready')}
      onError={() => setState('failed')}
    />
  )
}
