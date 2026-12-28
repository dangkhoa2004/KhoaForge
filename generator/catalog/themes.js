// The site's themes as design tokens. The first six names are the ones the library is written with.
// tests/generator/catalog.test.js checks the contrast of every pair in use.
import { SITE_THEMES } from './library.js'

export const TOKENS = ['canvas', 'card', 'soft', 'text', 'muted', 'accent', 'on-accent', 'line', 'success', 'warning', 'error', 'info']
const STATUS = {
  light: { success: '#14532d', warning: '#6b3a06', error: '#991b1b', info: '#1e3f7a' },
  dark: { success: '#86efac', warning: '#fcd34d', error: '#ffb4ab', info: '#a5d0ff' },
}
export const THEMES = SITE_THEMES.map(({ id, name, description, light, colors: c }) => {
  const scheme = light ? 'light' : 'dark'
  return {
    id, name, description, scheme,
    colors: { canvas: c.bg, card: c.raise, soft: c.stage, text: c.ink, muted: c.ink2, accent: c.tone, 'on-accent': c.bg, line: c.line, ...STATUS[scheme] },
  }
})
export const THEME_IDS = THEMES.map((t) => t.id)
export const themeOf = (id) => THEMES.find((t) => t.id === id)
