import data from '../data/themes.json'
import type { SiteTheme } from './types.ts'

export const THEMES: SiteTheme[] = data
// The variables in globals.css that a theme fills.
export const cssVariables = ({ colors }: SiteTheme) =>
  Object.entries({ ...colors, btn: colors.ink, btnink: colors.bg, ink3: colors.ink2 }).map(([name, value]) => ['--c-' + name, value])
