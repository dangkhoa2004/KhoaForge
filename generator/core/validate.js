import { BADGES, SHAPES, SIZES, TONES, badgeOf } from '../catalog/badges.js'
import { FRAMEWORKS } from '../catalog/frameworks.js'
import { ICON_COLORS, ICON_SIZES, ICON_STROKES } from '../catalog/icons.js'
import { COMPONENT_IDS, ICON_IDS, TEMPLATE_IDS } from '../catalog/library.js'
import { THEME_IDS } from '../catalog/themes.js'

export const LIMITS = { name: 64, description: 200, author: 100, version: 40, badge: 30 }
const WINDOWS = /^(con|prn|aux|nul|com\d|lpt\d)$/
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-(0|[1-9]\d*|\d*[a-z-][\da-z-]*)(\.(0|[1-9]\d*|\d*[a-z-][\da-z-]*))*)?$/i

export const slugify = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LIMITS.name)
    .replace(/^-+|-+$/g, '')

// One line of printable text. Control and bidirectional characters could hide content in a file.
const clean = (value, max) =>
  String(value ?? '')
    .replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g, ' ')
    .toWellFormed()
    .trim()
    .slice(0, max)
    .toWellFormed()


export function defaultConfig(framework = 'react-vite') {
  const f = FRAMEWORKS[framework]
  return {
    framework,
    version: f.versions[0],
    language: f.languages[0],
    ...(f.packageManagers.length && { packageManager: f.packageManagers[0] }),
    name: 'my-awesome-app',
    description: 'A project generated with KhoaForge Generator.',
    projectVersion: '1.0.0',
    author: '',
    templateId: 'saas-landing',
    selectedComponents: [],
    themeIds: ['dark'],
    defaultThemeId: 'dark',
    selectedIcons: [],
    iconSize: 24,
    iconStroke: 1.7,
    iconColor: 'currentColor',
    selectedBadges: [],
    badgeOptions: {},
    deps: [],
  }
}

// Moves a configuration to another framework, keeping what still applies.
export function switchFramework(config, framework) {
  const f = FRAMEWORKS[framework]
  const next = { ...config, framework, version: f.versions[0] }
  if (!f.languages.includes(next.language)) next.language = f.languages[0]
  if (!f.packageManagers.length) delete next.packageManager
  else if (!f.packageManagers.includes(next.packageManager)) next.packageManager = f.packageManagers[0]
  return next
}

// Returns a clean configuration plus the errors, each tied to a field. Nothing throws, because
// the form needs to show every problem at once. Only known IDs ever reach a generator.
export function validate(input) {
  const errors = []
  const fail = (field, code, params) => errors.push({ field, code, params })
  const raw = input && typeof input === 'object' ? input : {}
  const f = Object.hasOwn(FRAMEWORKS, raw.framework) ? FRAMEWORKS[raw.framework] : null
  if (!f) {
    fail('framework', 'framework')
    return { config: null, errors }
  }
  const config = { framework: raw.framework }
  const pick = (field, allowed, fallback = allowed[0]) => {
    config[field] = fallback
    if (raw[field] === undefined) return
    if (allowed.includes(raw[field])) config[field] = raw[field]
    else fail(field, 'choice', { allowed: allowed.join(', ') })
  }
  // A list of catalog IDs without repeats. Unknown entries are reported and left out.
  const ids = (field, catalog) => {
    const all = new Set(catalog)
    const known = (id) => all.has(id)
    const list = Array.isArray(raw[field]) ? raw[field].filter((id) => typeof id === 'string') : []
    const unique = [...new Set(list)]
    if (unique.length !== list.length) fail(field, 'duplicate')
    const unknown = unique.filter((id) => !known(id))
    if (unknown.length) fail(field, 'unknownIds', { ids: unknown.slice(0, 5).map((id) => id.slice(0, 40)).join(', ') })
    config[field] = unique.filter(known)
  }
  pick('version', f.versions)
  pick('language', f.languages)
  if (f.packageManagers.length) pick('packageManager', f.packageManagers)

  config.name = String(raw.name ?? '').trim()
  if (!config.name) fail('name', 'required')
  else if (config.name.length > LIMITS.name) fail('name', 'long', { max: LIMITS.name })
  else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(config.name)) fail('name', 'slug', { slug: slugify(config.name) })
  else if (WINDOWS.test(config.name)) fail('name', 'reserved')
  config.description = clean(raw.description, LIMITS.description)
  config.author = clean(raw.author, LIMITS.author)
  config.projectVersion = String(raw.projectVersion ?? '1.0.0').trim()
  if (config.projectVersion.length > LIMITS.version || !SEMVER.test(config.projectVersion))
    fail('projectVersion', 'semver')

  // ----- Template, components, themes and icons -----
  if (raw.templateId === undefined) fail('templateId', 'required')
  pick('templateId', TEMPLATE_IDS)
  ids('selectedComponents', COMPONENT_IDS)
  ids('themeIds', THEME_IDS)
  if (!config.themeIds.length) fail('themeIds', 'noTheme')
  config.defaultThemeId = raw.defaultThemeId ?? config.themeIds[0]
  if (config.themeIds.length && !config.themeIds.includes(config.defaultThemeId)) {
    fail('defaultThemeId', 'defaultTheme')
    config.defaultThemeId = config.themeIds[0]
  }
  ids('selectedIcons', ICON_IDS)
  pick('iconSize', ICON_SIZES, 24)
  pick('iconStroke', ICON_STROKES, 1.7)
  config.iconColor = raw.iconColor ?? 'currentColor'
  if (!ICON_COLORS.includes(config.iconColor) && !/^#[0-9a-f]{6}$/i.test(config.iconColor)) {
    fail('iconColor', 'color')
    config.iconColor = 'currentColor'
  }

  // ----- Badges -----
  ids('selectedBadges', BADGES.map((b) => b.id))
  config.badgeOptions = {}
  for (const id of config.selectedBadges) {
    const given = Object.hasOwn(raw.badgeOptions || {}, id) ? raw.badgeOptions[id] : {}
    const { defaults } = badgeOf(id)
    const choose = (key, list) => {
      if (given[key] === undefined || list.includes(given[key])) return given[key] ?? defaults[key]
      fail('selectedBadges', 'badgeOption', { id, key })
      return defaults[key]
    }
    const icon = given.icon || ''
    if (icon && !config.selectedIcons.includes(icon)) fail('selectedBadges', 'badgeIcon', { id })
    config.badgeOptions[id] = {
      text: clean(given.text ?? defaults.text, LIMITS.badge) || defaults.text,
      tone: choose('tone', TONES),
      size: choose('size', SIZES),
      shape: choose('shape', SHAPES),
      icon: config.selectedIcons.includes(icon) ? icon : '',
    }
  }

  // Unknown IDs stay in the list so that the resolver can name them.
  config.deps = Array.isArray(raw.deps)
    ? [...new Set(raw.deps.filter((id) => typeof id === 'string').map((id) => id.slice(0, 60)))].slice(0, 60)
    : []
  return { config, errors }
}
