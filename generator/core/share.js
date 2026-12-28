import { FRAMEWORKS } from '../catalog/frameworks.js'
import { DEPENDENCIES } from '../catalog/dependencies.js'
import { BADGES } from '../catalog/badges.js'
import { COMPONENT_IDS, ICON_IDS } from '../catalog/library.js'
import { THEME_IDS } from '../catalog/themes.js'
import { defaultConfig, validate } from './validate.js'

export const SCHEMA = 2
const TEXT = {
  framework: 'framework', version: 'version', language: 'language', pm: 'packageManager', name: 'name',
  description: 'description', v: 'projectVersion', author: 'author', template: 'templateId',
  theme: 'defaultThemeId', color: 'iconColor',
}
const NUMBERS = { size: 'iconSize', stroke: 'iconStroke' }
const LISTS = { components: 'selectedComponents', themes: 'themeIds', icons: 'selectedIcons', badges: 'selectedBadges', deps: 'deps' }
// A complete list is written as "all", because 500 names would make a very long link.
const ALL = { components: COMPONENT_IDS, themes: THEME_IDS, icons: ICON_IDS, badges: BADGES.map((b) => b.id) }
const BADGE_KEYS = ['text', 'tone', 'size', 'shape', 'icon']

// Only values that differ from the defaults, so links stay short.
export function toParams(config) {
  const defaults = defaultConfig(config.framework)
  const params = new URLSearchParams({ schema: SCHEMA, framework: config.framework, template: config.templateId })
  for (const [short, key] of Object.entries({ ...TEXT, ...NUMBERS }))
    if (config[key] !== undefined && config[key] !== defaults[key]) params.set(short, config[key])
  for (const [short, key] of Object.entries(LISTS))
    if (config[key].length && config[key].join() !== defaults[key].join()) params.set(short, ALL[short]?.length === config[key].length ? 'all' : config[key].join(','))
  // Validation fills in every option, so compare with what an untouched badge would get.
  const plain = validate({ ...config, badgeOptions: {} }).config
  for (const id of config.selectedBadges) {
    const options = config.badgeOptions[id]
    const changed = BADGE_KEYS.filter((k) => options?.[k] !== undefined && options[k] !== plain?.badgeOptions[id]?.[k])
    for (const key of changed) params.set(`badge.${id}.${key}`, options[key])
  }
  return params
}

// Treats the URL as untrusted. Invalid values fall back to the default and are reported.
export function fromParams(params) {
  if (!params.has('framework')) return null
  const ignored = new Set()
  const framework = params.get('framework')
  if (!Object.hasOwn(FRAMEWORKS, framework)) return { config: null, ignored: ['framework'] }
  if (params.has('schema') && params.get('schema') !== String(SCHEMA)) return { config: null, ignored: ['schema'] }
  const raw = defaultConfig(framework)
  const attempt = (short, change) => {
    const next = { ...raw, ...change }
    const before = validate(raw).errors.length
    if (validate(next).errors.length > before) ignored.add(short)
    else Object.assign(raw, change)
  }
  const list = (short) => params.get(short) === 'all' && ALL[short] ? ALL[short] : [...new Set((params.get(short) || '').split(',').filter(Boolean))].slice(0, 600)

  for (const short of ['version', 'language', 'pm', 'name', 'description', 'v', 'author', 'template'])
    if (params.has(short)) {
      if (short === 'pm' && !raw.packageManager) ignored.add(short)
      else attempt(short, { [TEXT[short]]: params.get(short) })
    }
  // One unknown name does not discard the rest of a list.
  for (const short of ['components', 'themes', 'icons', 'badges'])
    if (params.has(short)) {
      const good = list(short).filter((id) => ALL[short].includes(id))
      if (good.length !== list(short).length) ignored.add(short)
      if (good.length) raw[LISTS[short]] = good
    }
  if (!raw.themeIds.includes(raw.defaultThemeId)) raw.defaultThemeId = raw.themeIds[0]
  if (params.has('theme')) attempt('theme', { defaultThemeId: params.get('theme') })
  for (const [short, key] of Object.entries(NUMBERS))
    if (params.has(short)) attempt(short, { [key]: Number(params.get(short)) })
  if (params.has('color')) attempt('color', { iconColor: params.get('color') })
  for (const [key, value] of params) {
    const [head, id, option] = key.split('.')
    if (head === 'badge') {
      if (!raw.selectedBadges.includes(id) || !BADGE_KEYS.includes(option)) ignored.add(key.slice(0, 40))
      else attempt(key, { badgeOptions: { ...raw.badgeOptions, [id]: { ...raw.badgeOptions[id], [option]: value } } })
    } else if (key !== 'schema' && !(key in TEXT) && !(key in NUMBERS) && !(key in LISTS)) ignored.add(key.slice(0, 40))
  }
  // Conflicting choices stay, because the form explains them. Impossible ones do not.
  raw.deps = list('deps').filter((id) => {
    const fine = Object.hasOwn(DEPENDENCIES, id) && DEPENDENCIES[id].frameworks.includes(framework)
    if (!fine) ignored.add(id.slice(0, 40))
    return fine
  })
  return { config: validate(raw).config, ignored: [...ignored] }
}
