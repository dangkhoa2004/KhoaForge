import { BASE } from './routes.ts'
import { cssVariables, THEMES } from './theme-colors.ts'

// Runs in the document head, before the first paint:
// - sends an address of the old site, such as #/components, to its page
// - applies the stored theme, so the page never flashes in another one
// - hides entries that are about to animate in (motion.css shows them after a moment in any case)
export function headScript() {
  const themes = Object.fromEntries(THEMES.map((t) => [t.id, [t.light ? 'light' : 'dark', Object.fromEntries(cssVariables(t))]]))
  const run = (base: string, all: Record<string, [string, Record<string, string>]>, first: string) => {
    const [path, query] = location.hash.slice(2).split('?')
    if (location.hash.startsWith('#/')) {
      const local = /^component\/(local-.*)/.exec(path)
      const page = local ? 'local/?id=' + local[1] : path.replace(/\/+$/, '')
      return location.replace(base + '/' + page + (page && !local ? '/' : '') + (query ? (page === 'generator' ? '#' : '?') + query : ''))
    }
    const root = document.documentElement
    let prefs: { theme?: string; reduce?: boolean } = {}
    try {
      prefs = JSON.parse(localStorage.getItem('khoaforge:prefs') ?? '{}') || {}
    } catch {}
    const id = prefs.theme === 'auto' ? (matchMedia('(prefers-color-scheme:light)').matches ? 'light' : 'dark') : prefs.theme || 'dark'
    const [mode, colors] = all[id] || all[first]
    root.dataset.theme = mode
    for (const name in colors) root.style.setProperty(name, colors[name])
    root.classList.toggle('reduce', !!prefs.reduce)
    root.classList.add('booting')
  }
  return `(${run})(${JSON.stringify(BASE)},${JSON.stringify(themes)},${JSON.stringify(THEMES[0].id)})`
}
