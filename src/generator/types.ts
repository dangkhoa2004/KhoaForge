import type { IconRecord } from '../lib/types.ts'
import type { LogoTab } from '../lib/logos.ts'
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
  // What applyEdits adds: the texts in the other language, pictures, and links.
  words?: Record<string, Record<string, string>>
  pictures?: string[]
  linked?: boolean
  // Links of buttons that the script creates, by their text.
  madeLinks?: Record<string, string>
}

export type SiteLanguage = 'vi' | 'en'
// Changes to one library item. core/edits.ts explains the keys.
export interface ItemEdits {
  // The checksum of the design that the keys count in.
  sum?: string
  texts?: Partial<Record<SiteLanguage, Record<string, string>>>
  // An address, or "page:2" for the third page.
  links?: Record<string, string>
  pictures?: Record<string, { id: string; alt: string }>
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
  // Only themes that people make themselves have these. 1 keeps the corners as designed.
  radius?: number
  font?: FontId
}
export type FontId = 'sans' | 'humanist' | 'geometric' | 'serif' | 'mono'
export type CustomColor = 'canvas' | 'card' | 'soft' | 'text' | 'muted' | 'accent' | 'line'
export interface CustomTheme {
  id: string
  name: string
  colors: Record<CustomColor, string>
  radius: number
  font: FontId
}

// One address of the project. It shows a template, or components from top to bottom.
export interface Page {
  // The part after the slash. The first page is the home page, whose path is empty.
  path: string
  name: string
  templateId: string
  blocks: string[]
  // For search engines. Without one, the description of the project applies.
  description?: string
  // The name in the second language.
  translation?: string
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
export interface PlanLogo {
  key: string
  tab: LogoTab
  id: string
  name: string
  subtitle: string
  category: string
  url: string
  file: string
  bin?: string
  emoji?: string
  bg?: string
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
  pages: Page[]
  selectedComponents: string[]
  themeIds: string[]
  defaultThemeId: string
  customThemes: CustomTheme[]
  selectedIcons: string[]
  iconSize: number
  iconStroke: number
  iconColor: string
  selectedBadges: string[]
  badgeOptions: Record<string, BadgeOptions>
  selectedLogos: string[]
  deps: string[]
  // The first language is the one that the markup holds.
  siteLanguages: SiteLanguage[]
  // Where the project will be published, without a slash at the end.
  siteUrl: string
  // Pictures as data URLs. Edits, the favicon and the share image refer to them by ID.
  images: Record<string, string>
  favicon: string
  shareImage: string
  edits: Record<string, ItemEdits>
}
// What callers pass in. Validation accepts anything and reports what it cannot use.
// `templateId` is short for a home page with that template. Older links and stored data use it.
export type ConfigInput = Partial<Omit<Config, 'badgeOptions'>> & { templateId?: string; badgeOptions?: Record<string, Partial<BadgeOptions>> }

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
  // The content of a picture is Base64.
  binary?: boolean
}
export type Add = (path: string, content: string, options?: { executable?: boolean; binary?: boolean }) => void

export interface PlanPage {
  path: string
  name: string
  // The component that shows the page: the template itself, or a view that holds the blocks.
  view: string
  template?: LibraryItem
  blocks: LibraryItem[]
  description: string
  // The name in every language of the project.
  names: [SiteLanguage, string][]
}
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
  logos: PlanLogo[]
  pages: PlanPage[]
  home: PlanPage
  // Whether the project has several pages, and with them a menu.
  menu: boolean
  // The main language, and whether visitors can switch to another one.
  lang: SiteLanguage
  lingual: boolean
  // Whether something inside a library item leads to a page or an address.
  linked: boolean
  // Whether a theme changes corners or fonts, so that the styles have to leave them open.
  shaped: boolean
  templates: LibraryItem[]
  // The selected components, which the library page shows.
  components: LibraryItem[]
  // Every library item in the project, whichever page uses it.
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
  // A sentence about where the pages of the menu are listed.
  navigation?: string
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
