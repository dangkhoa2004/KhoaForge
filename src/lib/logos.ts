import meta from '../data/logos/meta.json' with { type: 'json' }

export const LOGO_TABS = ['brands', 'banks', 'dev', 'flags'] as const
export type LogoTab = (typeof LOGO_TABS)[number]

export interface BrandLogo {
  id: string
  name: string
  aliases?: string[]
  category: string
  bg?: string
  file: string
}
export interface BankLogo {
  id: string
  name: string
  fullName: string
  aliases?: string[]
  bin?: string
  color?: string
  files: Record<string, string>
}
export interface DevLogo {
  id: string
  name: string
  aliases?: string[]
  categories: string[]
  hex?: string
  files: Record<string, string>
}
export interface FlagLogo {
  id: string
  code: string
  name: string
  vi: string
  group: string
  alpha3?: string
  emoji?: string
  files: Record<string, string>
}

export const LOGOS_VERSION = meta.version
export const LOGOS_COUNTS = meta.counts
export const DEV_CATEGORIES = meta.techCategories
export const LOGOS_CDN = `https://cdn.jsdelivr.net/npm/vnlogos@${LOGOS_VERSION}/logos/`

export const logoURL = (file: string) => LOGOS_CDN + file

export const TAB_LABELS: Record<LogoTab, string> = {
  brands: 'Thương hiệu',
  banks: 'Ngân hàng',
  dev: 'Lập trình',
  flags: 'Quốc kỳ',
}

export const FLAG_GROUPS: Record<string, string> = {
  asia: 'Châu Á',
  europe: 'Châu Âu',
  'north-america': 'Bắc Mỹ',
  'south-america': 'Nam Mỹ',
  africa: 'Châu Phi',
  oceania: 'Châu Đại Dương',
  antarctica: 'Châu Nam Cực',
  regions: 'Vùng lãnh thổ',
  organizations: 'Tổ chức quốc tế',
}

export const VARIANT_OPTIONS: Record<Exclude<LogoTab, 'brands'>, [string, string][]> = {
  banks: [
    ['color', 'Wordmark (màu)'],
    ['round', 'Tròn (VietQR)'],
    ['mono', 'Đơn sắc'],
  ],
  dev: [
    ['icon', 'Màu gốc'],
    ['round', 'Tròn'],
    ['mono', 'Đơn sắc'],
    ['dark', 'Nền tối'],
  ],
  flags: [
    ['icon', 'Chữ nhật (4:3)'],
    ['square', 'Vuông (1:1)'],
    ['round', 'Tròn'],
  ],
}

// Picks the requested variant if the item has it, otherwise falls back to its primary file.
export function pickVariant(files: Record<string, string>, wanted: string): [key: string, file: string] {
  if (wanted && files[wanted]) return [wanted, files[wanted]]
  const fallback = Object.entries(files)[0]
  return fallback ?? ['', '']
}

const svgCache = new Map<string, Promise<string>>()
export function fetchSvg(file: string): Promise<string> {
  const cached = svgCache.get(file)
  if (cached) return cached
  const task = fetch(logoURL(file))
    .then((res) => {
      if (!res.ok) throw Error(`HTTP ${res.status}`)
      return res.text()
    })
    .catch((err) => {
      svgCache.delete(file)
      throw err
    })
  svgCache.set(file, task)
  return task
}

const JSX_ATTRS: Record<string, string> = {
  class: 'className',
  'clip-path': 'clipPath',
  'clip-rule': 'clipRule',
  'color-interpolation-filters': 'colorInterpolationFilters',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'flood-color': 'floodColor',
  'flood-opacity': 'floodOpacity',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'letter-spacing': 'letterSpacing',
  'mask-type': 'maskType',
  'mix-blend-mode': 'mixBlendMode',
  'paint-order': 'paintOrder',
  'shape-rendering': 'shapeRendering',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-opacity': 'strokeOpacity',
  'stroke-width': 'strokeWidth',
  'text-anchor': 'textAnchor',
  'vector-effect': 'vectorEffect',
  'xlink:href': 'xlinkHref',
  'xml:space': 'xmlSpace',
}

function pascalName(id: string) {
  const clean = id
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('')
  return (/^[0-9]/.test(clean) ? 'Logo' + clean : clean || 'Logo') + 'Icon'
}

// Converts raw SVG markup into a clean React JSX component.
export function svgToJsx(raw: string, id: string): string {
  const cleaned = raw
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim()
  const body = cleaned
    .replace(/\b(class|clip-path|clip-rule|color-interpolation-filters|fill-opacity|fill-rule|flood-color|flood-opacity|font-family|font-size|font-weight|letter-spacing|mask-type|mix-blend-mode|paint-order|shape-rendering|stop-color|stop-opacity|stroke-dasharray|stroke-dashoffset|stroke-linecap|stroke-linejoin|stroke-miterlimit|stroke-opacity|stroke-width|text-anchor|vector-effect|xlink:href|xml:space)=/g, (_, name: string) => `${JSX_ATTRS[name]}=`)
    .replace(/\sstyle="([^"]*)"/g, (_, value: string) => {
      const pairs = value
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((decl) => {
          const idx = decl.indexOf(':')
          if (idx === -1) return ''
          const prop = decl
            .slice(0, idx)
            .trim()
            .replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
          const val = decl.slice(idx + 1).trim().replace(/'/g, "\\'")
          return `${prop}: '${val}'`
        })
        .filter(Boolean)
      return pairs.length ? ` style={{ ${pairs.join(', ')} }}` : ''
    })
    .replace(/<svg\b/, '<svg {...props}')
  const name = pascalName(id)
  return `export function ${name}(props: React.SVGProps<SVGSVGElement>) {\n  return (\n    ${body}\n  )\n}\n`
}

export function htmlImg(file: string, name: string) {
  const alt = name.replaceAll('"', '&quot;')
  return `<img src="${logoURL(file)}" alt="${alt}" loading="lazy" />`
}
