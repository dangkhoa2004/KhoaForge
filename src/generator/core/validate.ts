import { BADGES, SHAPES, SIZES, TONES, badgeOf } from '../catalog/badges.ts'
import { FRAMEWORKS } from '../catalog/frameworks.ts'
import { ICON_COLORS, ICON_SIZES, ICON_STROKES } from '../catalog/icons.ts'
import { COMPONENT_IDS, ICON_IDS, TEMPLATE_IDS } from '../catalog/library.ts'
import { THEME_IDS } from '../catalog/themes.ts'
import type { BadgeOptions, Config, FrameworkId, PackageManager, Problem } from '../types.ts'

export const LIMITS = { name: 64, description: 200, author: 100, version: 40, badge: 30 }
const WINDOWS = /^(con|prn|aux|nul|com\d|lpt\d)$/
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-(0|[1-9]\d*|\d*[a-z-][\da-z-]*)(\.(0|[1-9]\d*|\d*[a-z-][\da-z-]*))*)?$/i

export const slugify = (value: unknown) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LIMITS.name)
    .replace(/^-+|-+$/g, '')

// One line of printable text. Control and bidirectional characters could hide content in a file.
const clean = (value: unknown, max: number) =>
  String(value ?? '')
    .replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g, ' ')
    .toWellFormed()
    .trim()
    .slice(0, max)
    .toWellFormed()


export function defaultConfig(framework: FrameworkId = 'react-vite'): Config {
  const f = FRAMEWORKS[framework]
  return {
    framework,
    version: f.versions[0],
    language: f.languages[0],
    ...(f.packageManagers.length > 0 && { packageManager: f.packageManagers[0] }),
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
export function switchFramework(config: Config, framework: FrameworkId): Config {
  const f = FRAMEWORKS[framework]
  const next: Config = { ...config, framework, version: f.versions[0] }
  if (!f.languages.includes(next.language)) next.language = f.languages[0]
  if (!f.packageManagers.length) delete next.packageManager
  else if (!f.packageManagers.includes(next.packageManager as PackageManager)) next.packageManager = f.packageManagers[0]
  return next
}

// Returns a clean configuration plus the errors, each tied to a field. Nothing throws, because
// the form needs to show every problem at once. Only known IDs ever reach a generator.
export function validate(input: unknown): { config: Config | null; errors: Problem[] } {
  const errors: Problem[] = []
  const fail = (field: keyof Config, code: string, params?: Record<string, unknown>) => errors.push({ field, code, params })
  const raw: Record<string, unknown> = input && typeof input === 'object' ? { ...input } : {}
  const f = Object.hasOwn(FRAMEWORKS, String(raw.framework)) ? FRAMEWORKS[raw.framework as FrameworkId] : null
  if (!f) {
    fail('framework', 'framework')
    return { config: null, errors }
  }
  const config = defaultConfig(raw.framework as FrameworkId)
  const pick = <K extends keyof Config>(field: K, allowed: NonNullable<Config[K]>[], fallback = allowed[0]) => {
    config[field] = fallback
    if (raw[field] === undefined) return
    const given = raw[field] as NonNullable<Config[K]>
    if (allowed.includes(given)) config[field] = given
    else fail(field, 'choice', { allowed: allowed.join(', ') })
  }
  // A list of catalog IDs without repeats. Unknown entries are reported and left out.
  const ids = (field: 'selectedComponents' | 'themeIds' | 'selectedIcons' | 'selectedBadges', catalog: string[]) => {
    const all = new Set(catalog)
    const known = (id: string) => all.has(id)
    const given = raw[field]
    const list: string[] = Array.isArray(given) ? given.filter((id) => typeof id === 'string') : []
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
  config.defaultThemeId = String(raw.defaultThemeId ?? config.themeIds[0])
  if (config.themeIds.length && !config.themeIds.includes(config.defaultThemeId)) {
    fail('defaultThemeId', 'defaultTheme')
    config.defaultThemeId = config.themeIds[0]
  }
  ids('selectedIcons', ICON_IDS)
  pick('iconSize', ICON_SIZES, 24)
  pick('iconStroke', ICON_STROKES, 1.7)
  config.iconColor = String(raw.iconColor ?? 'currentColor')
  if (!ICON_COLORS.includes(config.iconColor) && !/^#[0-9a-f]{6}$/i.test(config.iconColor)) {
    fail('iconColor', 'color')
    config.iconColor = 'currentColor'
  }

  // ----- Badges -----
  ids('selectedBadges', BADGES.map((b) => b.id))
  config.badgeOptions = {}
  const allOptions = (raw.badgeOptions || {}) as Record<string, Partial<BadgeOptions> | undefined>
  for (const id of config.selectedBadges) {
    const given = (Object.hasOwn(allOptions, id) && allOptions[id]) || {}
    const { defaults } = badgeOf(id)
    const choose = <K extends 'tone' | 'size' | 'shape'>(key: K, list: BadgeOptions[K][]): BadgeOptions[K] => {
      const value = given[key] as BadgeOptions[K] | undefined
      if (value === undefined) return defaults[key]
      if (list.includes(value)) return value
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
