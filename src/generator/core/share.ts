import { FRAMEWORKS } from '../catalog/frameworks.ts'
import { DEPENDENCIES } from '../catalog/dependencies.ts'
import { BADGES } from '../catalog/badges.ts'
import { COMPONENT_IDS, COMPONENTS, ICON_IDS, TEMPLATE_IDS, TEMPLATES } from '../catalog/library.ts'
import { LOGO_KEYS } from '../catalog/logos.ts'
import { CUSTOM_COLORS, THEME_IDS } from '../catalog/themes.ts'
import type { BadgeOptions, Config, CustomTheme, FrameworkId, ItemEdits, Page, SiteLanguage } from '../types.ts'
import { defaultConfig, HOME, validate } from './validate.ts'

export const SCHEMA = 2
const TEXT: Record<string, keyof Config> = {
  framework: 'framework', version: 'version', language: 'language', pm: 'packageManager', name: 'name',
  description: 'description', v: 'projectVersion', author: 'author',
  theme: 'defaultThemeId', color: 'iconColor', site: 'siteUrl',
}
const NUMBERS: Record<string, keyof Config> = { size: 'iconSize', stroke: 'iconStroke' }
type ListField = 'selectedComponents' | 'themeIds' | 'selectedIcons' | 'selectedBadges' | 'selectedLogos' | 'deps'
const LISTS: Record<string, ListField> = { components: 'selectedComponents', themes: 'themeIds', icons: 'selectedIcons', badges: 'selectedBadges', logos: 'selectedLogos', deps: 'deps' }
// A complete list is written as "all", because 500 names would make a very long link.
const ALL: Record<string, string[] | undefined> = { components: COMPONENT_IDS, themes: THEME_IDS, icons: ICON_IDS, badges: BADGES.map((b) => b.id), logos: LOGO_KEYS }
const BADGE_KEYS: (keyof BadgeOptions)[] = ['text', 'tone', 'size', 'shape', 'icon']

// A page is its path, its template or its components, and its name. A theme is its ID, colours,
// corners, font and name. The name comes last, because only it can hold any character.
const designOf = ({ templateId, blocks }: Page) => templateId || blocks.join()
const pageText = (page: Page) => [page.path, designOf(page), page.name].join('|')
function readPage(text: string): Page {
  const [path, design = '', ...name] = text.split('|')
  return { path, name: name.join('|'), ...readDesign(design) }
}
const readDesign = (design: string) => (TEMPLATE_IDS.includes(design) ? { templateId: design, blocks: [] } : { templateId: '', blocks: design.split(',').filter(Boolean).slice(0, 200) })
const themeText = ({ id, colors, radius, font, name }: CustomTheme) => [id, CUSTOM_COLORS.map((c) => colors[c].slice(1)).join('-'), radius, font, name].join('|')
function readTheme(text: string) {
  const [id, colors = '', radius, font, ...name] = text.split('|')
  const codes = colors.split('-')
  return { id, colors: Object.fromEntries(CUSTOM_COLORS.map((c, i) => [c, '#' + codes[i]])), radius: Number(radius), font, name: name.join('|') } as CustomTheme
}

// Pictures are too large for a link.
export const hasPictures = (config: Config) => !!config.favicon || !!config.shareImage || Object.values(config.edits).some((edits) => edits.pictures)
// Only values that differ from the defaults, so links stay short.
export function toParams(config: Config) {
  const defaults = defaultConfig(config.framework)
  const params = new URLSearchParams({ schema: String(SCHEMA), framework: config.framework })
  const [home, ...pages] = config.pages
  params.set(home.templateId ? 'template' : 'blocks', designOf(home))
  if (home.name !== HOME) params.set('home', home.name)
  for (const page of pages) params.append('page', pageText(page))
  for (const theme of config.customThemes) params.append('own', themeText(theme))
  for (const [short, key] of Object.entries({ ...TEXT, ...NUMBERS }))
    if (config[key] !== undefined && config[key] !== defaults[key]) params.set(short, String(config[key]))
  for (const [short, key] of Object.entries(LISTS))
    if (config[key].length && config[key].join() !== defaults[key].join()) params.set(short, ALL[short]?.length === config[key].length && config[key].every((id) => ALL[short]!.includes(id)) ? 'all' : config[key].join(','))
  // Validation fills in every option, so compare with what an untouched badge would get.
  const plain = validate({ ...config, badgeOptions: {} }).config
  for (const id of config.selectedBadges) {
    const options = config.badgeOptions[id]
    const changed = BADGE_KEYS.filter((k) => options?.[k] !== undefined && options[k] !== plain?.badgeOptions[id]?.[k])
    for (const key of changed) params.set(`badge.${id}.${key}`, options[key])
  }
  if (config.siteLanguages.join() !== defaults.siteLanguages.join()) params.set('lang', config.siteLanguages.join())
  config.pages.forEach(({ description, translation }, i) => {
    if (description) params.set('about.' + i, description)
    if (translation) params.set('alt.' + i, translation)
  })
  for (const [id, { sum, texts = {}, links = {} }] of Object.entries(config.edits)) {
    const changes = [...Object.entries(texts).flatMap(([lang, list]) => Object.entries(list).map(([key, text]) => [`t.${id}.${lang}.${key}`, text])), ...Object.entries(links).map(([key, link]) => [`l.${id}.${key}`, link])]
    if (changes.length && sum) params.set('s.' + id, sum)
    for (const [key, value] of changes) params.set(key, value)
  }
  return params
}

// Treats the URL as untrusted. Invalid values fall back to the default and are reported.
export function fromParams(params: URLSearchParams): { config: Config | null; ignored: string[] } | null {
  if (!params.has('framework')) return null
  const ignored = new Set<string>()
  const framework = params.get('framework') as FrameworkId
  if (!Object.hasOwn(FRAMEWORKS, framework)) return { config: null, ignored: ['framework'] }
  if (params.has('schema') && params.get('schema') !== String(SCHEMA)) return { config: null, ignored: ['schema'] }
  const raw = defaultConfig(framework)
  const attempt = (short: string, change: Record<string, unknown>) => {
    const next = { ...raw, ...change }
    const before = validate(raw).errors.length
    if (validate(next).errors.length > before) ignored.add(short)
    else Object.assign(raw, change)
  }
  const list = (short: string) => (params.get(short) === 'all' && [...(ALL[short] ?? [])]) || [...new Set((params.get(short) || '').split(',').filter(Boolean))].slice(0, 600)

  for (const short of ['version', 'language', 'pm', 'name', 'description', 'v', 'author', 'site'])
    if (params.has(short)) {
      if (short === 'pm' && !raw.packageManager) ignored.add(short)
      else attempt(short, { [TEXT[short]]: params.get(short) })
    }
  // A page that cannot be used is left out, and the others stay.
  const page = (short: string, change: (pages: Page[]) => Page[]) => attempt(short, { pages: change(raw.pages) })
  if (params.has('template')) page('template', ([home]) => [{ ...home, templateId: params.get('template')! }])
  else if (params.has('blocks')) page('blocks', ([home]) => [{ ...home, ...readDesign(params.get('blocks')!) }])
  if (params.has('home')) page('home', ([home]) => [{ ...home, name: params.get('home')! }])
  for (const text of params.getAll('page').slice(0, 40)) page('page', (pages) => [...pages, readPage(text)])
  for (const text of params.getAll('own').slice(0, 10)) attempt('own', { customThemes: [...raw.customThemes, readTheme(text)] })
  if (params.has('lang')) attempt('lang', { siteLanguages: params.get('lang')!.split(',') })
  // One unknown name does not discard the rest of a list.
  for (const short of ['components', 'themes', 'icons', 'badges', 'logos'])
    if (params.has(short)) {
      const good = list(short).filter((id) => ALL[short]!.includes(id) || (short === 'themes' && raw.customThemes.some((x) => x.id === id)))
      if (good.length !== list(short).length) ignored.add(short)
      if (good.length) raw[LISTS[short]] = good
    }
  if (!raw.themeIds.includes(raw.defaultThemeId)) raw.defaultThemeId = raw.themeIds[0]
  if (params.has('theme')) attempt('theme', { defaultThemeId: params.get('theme') })
  for (const [short, key] of Object.entries(NUMBERS))
    if (params.has(short)) attempt(short, { [key]: Number(params.get(short)) })
  if (params.has('color')) attempt('color', { iconColor: params.get('color') })
  const edits: Record<string, ItemEdits> = {}
  const wanted: [key: string, found: (kept: Config) => unknown][] = []
  for (const [key, value] of [...params].slice(0, 3000)) {
    const [head, id, option, last] = key.split('.')
    if (head === 'badge') {
      if (!raw.selectedBadges.includes(id) || !BADGE_KEYS.includes(option as keyof BadgeOptions)) ignored.add(key.slice(0, 40))
      else attempt(key, { badgeOptions: { ...raw.badgeOptions, [id]: { ...raw.badgeOptions[id], [option]: value } } })
    } else if (head === 'about' || head === 'alt') {
      const field = head === 'about' ? 'description' : 'translation'
      if (!raw.pages[+id]) ignored.add(key.slice(0, 40))
      else raw.pages = raw.pages.map((x, i) => (i === +id ? { ...x, [field]: value } : x))
    } else if (['t', 'l', 's'].includes(head) && id && Object.hasOwn(COMPONENTS, id) !== Object.hasOwn(TEMPLATES, id)) {
      const own = (edits[id] ??= {})
      if (head === 's') own.sum = value
      else if (head === 'l') (own.links ??= {})[option] = value
      else ((own.texts ??= {})[option as SiteLanguage] ??= {})[last] = value
      if (head !== 's') wanted.push([key, ({ edits: kept }) => (head === 'l' ? kept[id]?.links?.[option] : kept[id]?.texts?.[option as SiteLanguage]?.[last]) !== undefined])
    } else if (!['schema', 'lang', 'template', 'blocks', 'home', 'page', 'own'].includes(key) && !(key in TEXT) && !(key in NUMBERS) && !(key in LISTS)) ignored.add(key.slice(0, 40))
  }
  // Conflicting choices stay, because the form explains them. Impossible ones do not.
  raw.deps = list('deps').filter((id: string) => {
    const fine = Object.hasOwn(DEPENDENCIES, id) && DEPENDENCIES[id].frameworks.includes(framework)
    if (!fine) ignored.add(id.slice(0, 40))
    return fine
  })
  raw.edits = edits
  const { config } = validate(raw)
  for (const [key, found] of wanted) if (config && !found(config)) ignored.add(key.slice(0, 40))
  return { config, ignored: [...ignored] }
}
