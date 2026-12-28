import type { IconRecord } from '../lib/types.ts'
import type { NPM } from './catalog/versions.ts'

export type FrameworkId =
  | 'react-vite' | 'vue-vite' | 'svelte-vite' | 'nextjs' | 'angular' | 'nuxt'
  | 'sveltekit' | 'astro' | 'blazor' | 'vaadin' | 'flutter-web' | 'html'
export type PackageName = keyof typeof NPM
export type PackageManager = 'npm' | 'pnpm' | 'yarn'
export type Language = 'typescript' | 'javascript' | 'csharp' | 'java' | 'dart'
export type Kind = 'template' | 'component'

export interface Framework {
  name: string
  accent: string
  mark: string
  versions: string[]
  languages: Language[]
  packageManagers: PackageManager[]
  prod: PackageName[]
  dev: PackageName[]
  ts: PackageName[]
  load: () => Promise<{ default: (plan: Plan) => void }>
}

// One list for every framework, or one per framework with '*' as the fallback.
export type PackageList = PackageName[] | Partial<Record<FrameworkId | '*', PackageName[]>>
export interface Dependency {
  name: string
  category: string
  frameworks: FrameworkId[]
  keywords: string
  text: [vi: string, en: string]
  prod?: PackageList
  dev?: PackageList
  ts?: PackageList
  instead?: Partial<Record<FrameworkId, string[]>>
  exclusive?: string
  kind?: 'tool'
}

export interface LibraryItem {
  id: string
  kind: Kind
  name: string
  category: string
  tags: string[]
  component: string
  html: string
  css: string
  js: string
  themed: boolean
}

export type Token =
  | 'canvas' | 'card' | 'soft' | 'text' | 'muted' | 'accent' | 'on-accent' | 'line'
  | 'success' | 'warning' | 'error' | 'info'
export interface Theme {
  id: string
  name: string
  description: string
  scheme: 'light' | 'dark'
  colors: Record<Token, string>
}

export type Tone = 'success' | 'warning' | 'error' | 'info' | 'accent' | 'text' | 'muted'
export type BadgeSize = 'sm' | 'md' | 'lg'
export type BadgeShape = 'rounded' | 'pill' | 'square'
export type BadgeLook = 'dot' | 'soft' | 'solid' | 'outline'
export interface BadgeOptions {
  text: string
  tone: Tone
  size: BadgeSize
  shape: BadgeShape
  icon: string
}
export interface BadgeEntry {
  id: string
  name: string
  defaults: BadgeOptions
  look: BadgeLook
}
export interface BadgeView extends Omit<BadgeOptions, 'icon'> {
  look: BadgeLook
  icon?: IconRecord
}
export interface PlanBadge extends BadgeView {
  id: string
}

export interface Config {
  framework: FrameworkId
  version: string
  language: Language
  packageManager?: PackageManager
  name: string
  description: string
  projectVersion: string
  author: string
  templateId: string
  selectedComponents: string[]
  themeIds: string[]
  defaultThemeId: string
  selectedIcons: string[]
  iconSize: number
  iconStroke: number
  iconColor: string
  selectedBadges: string[]
  badgeOptions: Record<string, BadgeOptions>
  deps: string[]
}
// What callers pass in. Validation accepts anything and reports what it cannot use.
export type ConfigInput = Partial<Omit<Config, 'badgeOptions'>> & { badgeOptions?: Record<string, Partial<BadgeOptions>> }

export interface FixStep {
  add?: string
  remove?: string
}
export interface Problem {
  code: string
  field?: string
  params?: Record<string, unknown>
  fixes?: FixStep[][]
}
export interface Package {
  name: string
  version: string
  // Why the package is there: base, bundle or the ID of a choice.
  by: string
}
export interface Packages {
  prod: Package[]
  dev: Package[]
}
export interface Resolution {
  selected: string[]
  packages: Packages
  errors: Problem[]
  warnings: Problem[]
}

export interface ProjectFile {
  path: string
  content: string
  language: string
  executable: boolean
}
export type Add = (path: string, content: string, options?: { executable?: boolean }) => void

// Everything the generators read.
export interface Plan {
  config: Config
  selected: string[]
  packages: Packages
  warnings: Problem[]
  has: (...ids: string[]) => boolean
  ts: boolean
  T: (annotation: string) => string
  x: 'ts' | 'js'
  themes: Theme[]
  defaultTheme: Theme
  multi: boolean
  icons: IconRecord[]
  badges: PlanBadge[]
  template: LibraryItem
  components: LibraryItem[]
  items: LibraryItem[]
  showcase: boolean
  add: Add
  // Set by a generator for the shared files that it writes afterwards.
  examples?: boolean
  testCommand?: string
  prettier?: { plugins: string[] }
  paths?: Paths
  dockerPort?: number
  scripts?: Record<string, string>
}
// How the README of a framework names the parts of the project.
export interface Paths {
  page?: string
  themes?: string
  item?: string
  register?: string
  badge?: string
  icon?: string
}
export interface Project {
  files: ProjectFile[]
  warnings: Problem[]
  metadata: { root: string; framework: FrameworkId; catalog: string; count: number; packages: Packages }
}

// A folder or file and what it is for. Falsy entries are left out of the README.
export type StructureEntry = readonly [path: string, text: string]
export type Falsy = false | 0 | '' | null | undefined
