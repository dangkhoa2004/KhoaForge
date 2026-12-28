// The site's themes as design tokens. The first six names are the ones the library is written with.
// tests/generator/catalog.test.ts checks the contrast of every pair in use.
import type { Theme, Token } from '../types.ts'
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
export function themeOf(id: string): Theme {
  const theme = byId.get(id)
  if (!theme) throw Error('Unknown theme: ' + id)
  return theme
}
