import { flushSync } from 'react-dom'
import { isLite, isStill, media } from './device.ts'
import { updateSmoothScroll } from './scroll.ts'
import { createStore, useStore } from './store.ts'
import { cssVariables, THEMES } from './theme-colors.ts'
import { save, subscribeUserData, userData } from './user-data.ts'

export type Mode = 'light' | 'dark'
const system = media('(prefers-color-scheme:light)')
export const resolveTheme = (id: string) =>
  THEMES.find((t) => t.id === (id === 'auto' ? (system?.matches ? 'light' : 'dark') : id)) ?? THEMES[0]

const mode = createStore<Mode>(typeof document === 'undefined' ? 'dark' : (document.documentElement.dataset.theme as Mode))
export const currentMode = mode.get
export const onModeChange = mode.subscribe
export const useMode = () => useStore(mode, 'dark')

// Writes the preferences to <html>. The script in the document head does the same before first paint.
export function applyPrefs() {
  const { theme, reduce } = userData().prefs
  const shown = resolveTheme(theme)
  const root = document.documentElement
  root.dataset.theme = shown.light ? 'light' : 'dark'
  root.classList.toggle('reduce', reduce)
  root.classList.toggle('lite', isLite())
  for (const [name, value] of cssVariables(shown)) root.style.setProperty(name, value)
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = shown.colors.bg
  updateSmoothScroll()
  mode.set(shown.light ? 'light' : 'dark')
}
export function startThemes() {
  applyPrefs()
  const stop = subscribeUserData(applyPrefs)
  system?.addEventListener('change', applyPrefs)
  return () => {
    stop()
    system?.removeEventListener('change', applyPrefs)
  }
}
export const setTheme = (theme: string) => void save('prefs', { ...userData().prefs, theme })

// The other pictures of the cards on the screen load when the mode changes. Without them the new theme
// would spread with empty cards. A slow connection does not hold it up for long.
function picturesShown() {
  const missing = [...document.querySelectorAll<HTMLImageElement>('.picture')].filter((picture) => {
    const { top, bottom, width } = picture.getBoundingClientRect()
    return width && bottom > 0 && top < innerHeight && !picture.complete
  })
  for (const picture of missing) picture.loading = 'eager'
  return Promise.race([Promise.allSettled(missing.map((picture) => picture.decode())), new Promise((done) => setTimeout(done, 400))])
}
// Spreads the new theme from a point. `kind` picks the animation in motion.css.
export function transitionAt(x: number, y: number, kind: Mode | 'palette', change: () => void, done?: () => void) {
  const root = document.documentElement
  const set = () => flushSync(change)
  if (root.dataset.vt) return
  if (isStill() || isLite() || !document.startViewTransition) {
    set()
    return done?.()
  }
  root.style.setProperty('--lx', x + 'px')
  root.style.setProperty('--ly', y + 'px')
  root.style.setProperty('--rmax', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 180 + 'px')
  root.dataset.vt = kind
  const transition = document.startViewTransition(() => {
    set()
    return picturesShown()
  })
  transition.ready.catch(() => {})
  const clear = () => {
    delete root.dataset.vt
    done?.()
  }
  transition.finished.then(clear, clear)
}
export function spreadTheme(button: HTMLElement, theme: string) {
  const box = button.getBoundingClientRect()
  transitionAt(box.left + box.width / 2, box.top + box.height / 2, 'palette', () => setTheme(theme))
}
