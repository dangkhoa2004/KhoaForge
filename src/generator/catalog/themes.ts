// The site's themes as design tokens, and themes that people make themselves. The first six names
// are the ones the library is written with.
// tests/generator/catalog.test.ts checks the contrast of every pair in use.
import { contrast, luminance, readable } from '../core/contrast.ts'
import type { Config, CustomColor, CustomTheme, FontId, Theme, Token } from '../types.ts'
import { SITE_THEMES } from './library.ts'

export const TOKENS: Token[] = ['canvas', 'card', 'soft', 'text', 'muted', 'accent', 'on-accent', 'line', 'success', 'warning', 'error', 'info']
const STATUS = {
  light: { success: '#14532d', warning: '#6b3a06', error: '#991b1b', info: '#1e3f7a' },
  dark: { success: '#86efac', warning: '#fcd34d', error: '#ffb4ab', info: '#a5d0ff' },
}
export const THEMES: Theme[] = SITE_THEMES.map(({ id, name, description, light, colors: c }) => {
  const scheme: Theme['scheme'] = light ? 'light' : 'dark'
  return {
    id, name, description, scheme,
    colors: { canvas: c.bg, card: c.raise, soft: c.stage, text: c.ink, muted: c.ink2, accent: c.tone, 'on-accent': c.bg, line: c.line, ...STATUS[scheme] },
  }
})
export const THEME_IDS = THEMES.map((t) => t.id)
const byId = new Map(THEMES.map((theme) => [theme.id, theme]))

// ----- Own themes -----
export const CUSTOM_COLORS: CustomColor[] = ['canvas', 'card', 'soft', 'text', 'muted', 'accent', 'line']
export const CUSTOM_IDS = ['custom-1', 'custom-2', 'custom-3', 'custom-4', 'custom-5']
export const RADII = [0, 0.5, 1, 1.5]
// Fonts that computers and phones already have, so that nothing has to be downloaded.
export const FONTS: Record<FontId, string> = {
  sans: '',
  humanist: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', sans-serif",
  geometric: "Avenir, Montserrat, Corbel, 'URW Gothic', sans-serif",
  serif: "Charter, 'Bitstream Charter', Cambria, Georgia, serif",
  mono: "ui-monospace, 'Cascadia Code', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
}
const made = new WeakMap<CustomTheme, Theme>()
// The remaining colours follow from the chosen ones.
export function customTheme(custom: CustomTheme): Theme {
  const known = made.get(custom)
  if (known) return known
  const { id, name, colors, radius, font } = custom
  const scheme = luminance(colors.canvas) > 0.18 ? 'light' : 'dark'
  const onAccent = [colors.canvas, colors.text, '#ffffff', '#000000'].sort((a, b) => Math.min(4.5, contrast(b, colors.accent)) - Math.min(4.5, contrast(a, colors.accent)))[0]
  const status = Object.fromEntries(Object.entries(STATUS[scheme]).map(([tone, color]) => [tone, readable(color, [colors.canvas], 5.5)])) as (typeof STATUS)['light']
  const theme: Theme = { id, name, description: '', scheme, colors: { ...colors, 'on-accent': onAccent, ...status }, radius, font }
  made.set(custom, theme)
  return theme
}
export function themeOf(id: string, own: CustomTheme[] = []): Theme {
  const custom = own.find((t) => t.id === id)
  const theme = custom ? customTheme(custom) : byId.get(id)
  if (!theme) throw Error('Unknown theme: ' + id)
  return theme
}
export const themesOf = ({ themeIds, customThemes }: Config) => themeIds.map((id) => themeOf(id, customThemes))

// What people have to be able to read, and the least contrast for it.
const PAIRS: [CustomColor, CustomColor, number][] = [
  ['text', 'canvas', 7], ['text', 'card', 7], ['text', 'soft', 4.5], ['muted', 'canvas', 4.5], ['muted', 'card', 4.5], ['accent', 'canvas', 3], ['accent', 'card', 3],
]
export interface Weak {
  color: CustomColor
  surface: CustomColor
  ratio: number
  least: number
}
export const weakPairs = (colors: CustomTheme['colors']): Weak[] =>
  PAIRS.map(([color, surface, least]) => ({ color, surface, least, ratio: contrast(colors[color], colors[surface]) })).filter((x) => x.ratio < x.least)
// Changes only the colours that are hard to read, and as little as possible.
export function fixColors(colors: CustomTheme['colors']): CustomTheme['colors'] {
  const next = { ...colors }
  for (const color of ['text', 'muted', 'accent'] as const) {
    const pairs = PAIRS.filter(([c]) => c === color)
    next[color] = readable(colors[color], pairs.map(([, surface]) => colors[surface]), Math.max(...pairs.map(([, , least]) => least)))
  }
  return next
}
// A new theme starts from an existing one.
export function newTheme(base: Theme, taken: CustomTheme[], name: string): CustomTheme | null {
  const id = CUSTOM_IDS.find((x) => !taken.some((t) => t.id === x))
  if (!id) return null
  return { id, name, colors: Object.fromEntries(CUSTOM_COLORS.map((c) => [c, base.colors[c]])) as CustomTheme['colors'], radius: base.radius ?? 1, font: base.font ?? 'sans' }
}
