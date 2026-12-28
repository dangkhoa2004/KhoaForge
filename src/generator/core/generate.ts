import { badgeOf } from '../catalog/badges.ts'
import { FRAMEWORKS } from '../catalog/frameworks.ts'
import { iconSvg } from '../catalog/icons.ts'
import { COMPONENTS, iconOf, TEMPLATES } from '../catalog/library.ts'
import { themeOf } from '../catalog/themes.ts'
import { CATALOG, SITE } from '../catalog/versions.ts'
import { resolve } from './resolve.ts'
import { json } from './text.ts'
import { validate } from './validate.ts'
import type { Add, Config, ConfigInput, LibraryItem, Plan, PlanBadge, Problem, Project, Resolution } from '../types.ts'
import { VirtualFS } from './vfs.ts'

export class ConfigError extends Error {
  readonly errors: Problem[]
  constructor(errors: Problem[]) {
    super('Invalid configuration: ' + errors.map((e) => e.code).join(', '))
    this.errors = errors
  }
}

// Validation and dependency resolution, without loading a template or a generator.
export function check(input: unknown): { config: Config | null; errors: Problem[]; warnings: Problem[]; resolution: Resolution | null } {
  const { config, errors } = validate(input)
  if (!config) return { config, errors, warnings: [], resolution: null }
  const resolution = resolve(config)
  return { config, errors: [...errors, ...resolution.errors], warnings: resolution.warnings, resolution }
}

// Everything the generators read. Project, preview and the separate downloads all start here.
export type Draft = Omit<Plan, 'add'>
export async function createPlan(input: ConfigInput): Promise<Draft> {
  const { config, errors, warnings, resolution } = check(input)
  if (errors.length || !config || !resolution) throw new ConfigError(errors)
  const icons = config.selectedIcons.map((id) => iconOf.get(id)!)
  const badges = config.selectedBadges.map((id): PlanBadge => {
    const options = config.badgeOptions[id]
    return { id, ...options, look: badgeOf(id).look, icon: icons.find((i) => i.name === options.icon) }
  })
  const template = TEMPLATES[config.templateId]
  const components = config.selectedComponents.map((id) => COMPONENTS[id])
  const { selected, packages } = resolution
  const active = new Set(selected)
  const ts = config.language === 'typescript'
  return {
    config,
    selected,
    packages,
    warnings,
    has: (...ids) => ids.some((id) => active.has(id)),
    ts,
    // Type annotations written inline in a template vanish in JavaScript projects.
    T: (annotation) => (ts ? annotation : ''),
    x: ts ? 'ts' : 'js',
    themes: config.themeIds.map(themeOf),
    defaultTheme: themeOf(config.defaultThemeId),
    multi: config.themeIds.length > 1,
    icons,
    badges,
    template,
    components,
    items: [template, ...components],
    // The library page shows everything that was selected next to the template.
    showcase: components.length + icons.length + badges.length > 0,
  }
}
// A single SVG file cannot read the project's tokens, so token names become their light colour.
const fileColor = ({ iconColor, defaultThemeId }: Config) => (themeOf(defaultThemeId).colors as Record<string, string>)[iconColor] || iconColor

async function collect(plan: Draft, write: (add: Add) => void): Promise<Project> {
  const vfs = new VirtualFS()
  await write((path, content, options) => vfs.add(path, content, options))
  const files = vfs.list()
  return {
    files,
    warnings: plan.warnings,
    metadata: {
      root: plan.config.name,
      framework: plan.config.framework,
      catalog: CATALOG.version,
      count: files.length,
      packages: plan.packages,
    },
  }
}

// The same input and catalog always give the same files. Source preview and ZIP share the result.
export async function generateProject(input: ConfigInput) {
  const plan = await createPlan(input)
  const { default: generator } = await FRAMEWORKS[plan.config.framework].load()
  return collect(plan, (add) => generator({ ...plan, add }))
}

// Download B: the selected icons on their own.
export async function generateIcons(input: ConfigInput) {
  const plan = await createPlan({ ...input, deps: [] })
  const { icons, config } = plan
  if (!icons.length) throw new ConfigError([{ field: 'selectedIcons', code: 'required' }])
  const options = { size: config.iconSize, stroke: config.iconStroke, color: fileColor(config) }
  const result = await collect(plan, (add) => {
    for (const icon of icons) add(`svg/${icon.name}.svg`, iconSvg(icon, options) + '\n')
    add('README.md', `# Icons\n\n${icons.length} icons from the [KhoaForge library](${SITE}icons/), MIT License.\n`)
    add('icons.json', json({ source: SITE, license: 'MIT', ...options, icons: icons.map(({ name, category }) => ({ name, category, file: `svg/${name}.svg` })) }))
  })
  return { ...result, metadata: { ...result.metadata, root: `${config.name}-icons` } }
}

// Download C: the badge component of the chosen framework, its styles and an example.
export async function generateBadges(input: ConfigInput) {
  const plan = await createPlan({ ...input, deps: [] })
  if (!plan.badges.length) throw new ConfigError([{ field: 'selectedBadges', code: 'required' }])
  const { badgeKit } = await import('../generators/badge.ts')
  const result = await collect(plan, (add) => badgeKit({ ...plan, add }))
  return { ...result, metadata: { ...result.metadata, root: `${plan.config.name}-badges` } }
}

// A self-contained page for the live preview: the template, or the library page of the project.
export async function renderPreview(input: ConfigInput, options?: { themeId?: string; page?: 'home' | 'library'; extra?: string }) {
  const plan = await createPlan({ ...input, framework: 'html', language: 'javascript', version: undefined, packageManager: undefined, deps: [] })
  const { previewDocument } = await import('../generators/html.ts')
  return previewDocument({ ...plan, add: () => {} }, options)
}
// One library item on its own, for the pickers.
export async function renderItem(item: LibraryItem, themeId: string, options?: { extra?: string }) {
  const { itemDocument } = await import('../generators/html.ts')
  return itemDocument(item, themeOf(themeId), options)
}
