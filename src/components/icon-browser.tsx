'use client'
import { memo, Suspense, useDeferredValue, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import icons from '../data/icons.json'
import { copy } from '../lib/feedback'
import { animated, motionOf, MOTION_IDS, MOTIONS, type Motion } from '../lib/motion/icons'
import { iconSvg } from '../lib/svg'
import { norm } from '../lib/text'
import { resolveTheme } from '../lib/themes'
import type { IconRecord } from '../lib/types'
import { useAddress } from '../lib/use-address'
import { useUserData } from '../lib/user-data'
import { ColorField } from './color-field'
import { Entered } from './entered'
import { Glyph, Icon } from './icon'
import { Paged, pageOf, readPage, writePage } from './pager'
import { Select, toOptions, type Option } from './select'

const GROUPS: Option[] = [['', 'Tất cả nhóm'], ...toOptions(new Set(icons.map((i) => i.category)))]
const KINDS: Option[] = [['', 'Hoạt ảnh tự chọn'], ...MOTION_IDS.map((id): Option => [id, MOTIONS[id][0]])]
// Full rows with 2, 3 and 5 columns.
const PAGE_SIZE = 60
const FORMATS: Option[] = [['svg', 'Copy dạng SVG'], ['html', 'Copy dạng HTML'], ['motion', 'Copy SVG động']]

export function IconBrowser() {
  return (
    <Suspense fallback={<Browser query="" group="" page={1} change={() => {}} />}>
      <LinkedBrowser />
    </Suspense>
  )
}
function LinkedBrowser() {
  const { params, write } = useAddress()
  const wanted = params.get('group') ?? ''
  const group = GROUPS.some(([id]) => id === wanted) ? wanted : ''
  return (
    <>
      <Browser query={params.get('q') ?? ''} group={group} page={readPage(params)} change={(q, group, page) => write({ q, group, page: writePage(page) })} />
      <Entered />
    </>
  )
}
interface BrowserProps {
  query: string
  group: string
  page: number
  change: (query: string, group: string, page: number) => void
}
function Browser({ query, group, page: wanted, change }: BrowserProps) {
  const [kind, setKind] = useState('')
  const [format, setFormat] = useState('svg')
  const [size, setSize] = useState(32)
  const [stroke, setStroke] = useState(1.75)
  const [ownColor, setColor] = useState('')
  const { theme } = useUserData().prefs
  const color = ownColor || resolveTheme(theme).colors.tone
  const q = useDeferredValue(query)
  const shown = useMemo(() => icons.filter((i) => (!group || group === i.category) && norm(i.name + ' ' + i.category).includes(norm(q))), [group, q])
  const { page, pages, items } = pageOf(shown, wanted, PAGE_SIZE)
  const motionFor = (icon: IconRecord) => (kind || motionOf(icon.name)) as Motion
  function copyIcon(e: MouseEvent) {
    const name = (e.target as Element).closest<HTMLElement>('[data-symbol]')?.dataset.symbol
    const icon = icons.find((i) => i.name === name)
    if (!icon) return
    const plain = iconSvg(icon.path, { size, color, stroke })
    const svg = format === 'motion' ? animated(plain, motionFor(icon)) : plain
    const text = format === 'html' ? `<span role="img" aria-label="${name}">${svg}</span>` : svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    void copy(text, 'Đã sao chép icon ' + name)
  }
  return (
    <>
      <div className="filters box">
        <input type="search" aria-label="Tìm icon" placeholder="Tìm icon…" value={query} onChange={(e) => change(e.target.value, group, 1)} />
        <Select label="Nhóm icon" value={group} options={GROUPS} onChange={(next) => change(query, next, 1)} />
        <Select id="motion-kind" label="Hoạt ảnh" value={kind} options={KINDS} onChange={setKind} />
        <Select id="copy-kind" label="Định dạng sao chép" value={format} options={FORMATS} onChange={setFormat} />
        <label>
          Kích thước <output>{size}px</output>
          <input type="range" aria-label="Kích thước" min="12" max="64" value={size} onChange={(e) => setSize(e.target.valueAsNumber)} />
        </label>
        <label>
          Nét <output>{stroke}</output>
          <input type="range" aria-label="Nét" min=".5" max="4" step=".25" value={stroke} onChange={(e) => setStroke(e.target.valueAsNumber)} />
        </label>
        <label className="flex items-center gap-2">
          Màu
          <ColorField value={color} onChange={setColor} />
        </label>
      </div>
      <Paged page={page} pages={pages} onPage={(next) => change(query, group, next)} status={<p id="icon-count" role="status" className="text-sm text-ink2">{shown.length} icon</p>}>
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
          id="symbols"
          onClick={copyIcon}
          style={{ '--icon-size': size + 'px', '--icon-color': color, '--icon-stroke': stroke } as CSSProperties}
        >
          {items.map((icon) => (
            <Symbol icon={icon} motion={motionFor(icon)} key={icon.name} />
          ))}
          {!shown.length && <p>Không tìm thấy icon.</p>}
        </div>
      </Paged>
    </>
  )
}
// The size, colour and stroke reach the drawing through CSS variables, so moving a slider does not
// render the cards again.
const Symbol = memo(function Symbol({ icon: { name, path }, motion }: { icon: IconRecord; motion: Motion }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  function confirm() {
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1200)
  }
  return (
    <article className="box !p-3 text-center lively relative">
      <button type="button" className="flex justify-center items-center h-24 w-full rounded-xl" data-play aria-label={'Phát hoạt ảnh ' + name}>
        <Glyph path={path} motion={motion} />
      </button>
      <p className="text-sm truncate">{name}</p>
      <button type="button" className="ib copy-icon" data-symbol={name} aria-label={'Sao chép icon ' + name} title="Sao chép" onClick={confirm}>
        <Icon name={copied ? 'check' : 'copy'} size={17} />
      </button>
    </article>
  )
})
