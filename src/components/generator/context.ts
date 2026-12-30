import { createContext, use } from 'react'
import type { Lang, Translate } from '../../generator/i18n'
import type { BadgeOptions, Config, Problem, Resolution, Theme } from '../../generator/types'

// `whole` keeps a change from joining the one before it in the history.
export type Change = (patch: Partial<Config> | ((config: Config) => Partial<Config>), options?: { whole?: boolean }) => void
export interface GeneratorState {
  lang: Lang
  t: Translate
  config: Config
  errors: Problem[]
  warnings: Problem[]
  resolution: Resolution | null
  // The options of every selected badge, with defaults filled in.
  badgeOptions: Record<string, BadgeOptions>
  change: Change
  // The theme in the previews, which can differ from the default one of the project.
  shownTheme: string
  theme: Theme
  showTheme: (id: string | null) => void
  // Opens a design in the large dialog. An empty ID opens the current preview.
  // `block` means that the component belongs to the page that is being built.
  look: (id: string, block?: boolean) => void
}
export const GeneratorContext = createContext<GeneratorState | null>(null)
export const useGenerator = () => use(GeneratorContext)!
