import { useState } from 'react'
import { TEMPLATES } from '../../generator/catalog/library'
import { CUSTOM_IDS, customTheme, newTheme, THEME_IDS, THEMES } from '../../generator/catalog/themes'
import { toggle } from '../../generator/search'
import { ask, toast } from '../../lib/feedback'
import { Icon } from '../icon'
import { useGenerator } from './context'
import { Bulk, FieldErrors, keepFocus } from './controls'
import { ThemeEditor } from './theme-editor'

export function ThemeSection() {
  const { config, t, change, shownTheme, theme: shown, showTheme } = useGenerator()
  const { themeIds, defaultThemeId, customThemes, pages } = config
  const [editing, setEditing] = useState<string | null>(null)
  const edited = customThemes.find((x) => x.id === editing)
  const n = themeIds.length
  const fixed = [...new Set(pages.map((p) => TEMPLATES[p.templateId]).filter((x) => x && !x.themed).map((x) => x.name))]
  function pick(id: string, on: boolean) {
    const next = toggle(themeIds, id, on)
    if (!next.length) return toast(t('lastTheme'))
    if (on) showTheme(id)
    else if (shownTheme === id) showTheme(null)
    change({ themeIds: next, defaultThemeId: next.includes(defaultThemeId) ? defaultThemeId : next[0] })
  }
  function create() {
    // Two themes with one name could not be told apart in the switcher.
    let number = customThemes.length + 1
    while (customThemes.some((x) => x.name === t('themeN', { n: number }))) number++
    const own = newTheme(shown, customThemes, t('themeN', { n: number }))
    if (!own) return
    change((c) => ({ customThemes: [...c.customThemes, own], themeIds: [...c.themeIds, own.id] }))
    open(own.id)
  }
  function open(id: string) {
    showTheme(id)
    setEditing(id)
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[name="theme.name"]')?.focus())
  }
  async function remove(id: string, name: string) {
    if (!(await ask(t('removeThemeAsk', { name }), { detail: t('removePageDetail'), yes: t('removeTheme'), no: t('cancel'), danger: true }))) return
    if (editing === id) setEditing(null)
    showTheme(null)
    change((c) => {
      const left = c.themeIds.filter((x) => x !== id)
      const themeIds = left.length ? left : [THEME_IDS[0]]
      return { customThemes: c.customThemes.filter((x) => x.id !== id), themeIds, defaultThemeId: themeIds.includes(c.defaultThemeId) ? c.defaultThemeId : themeIds[0] }
    })
  }
  return (
    <div id="g-theme">
      {/* A project always has one theme, so the default one stays. */}
      <Bulk
        kind="theme"
        found={THEMES.length + customThemes.length}
        all={THEMES.length + customThemes.length}
        chosen={n}
        least={1}
        onAll={() => change({ themeIds: [...THEME_IDS, ...customThemes.map((x) => x.id)] })}
        onNone={() => change({ themeIds: [defaultThemeId] })}
      />
      <p className="g-status" role="status">
        {n > 1 ? t('manyThemes', { n }) : t('oneTheme')}
        {fixed.length > 0 && ' ' + t('ownPalette', { name: fixed.join(', ') })}
      </p>
      <div className="g-get g-new-theme">
        <button type="button" className="chip" data-g="new-theme" disabled={customThemes.length >= CUSTOM_IDS.length} onClick={create}>
          <Icon name="plus" size={16} />
          {t('newTheme')}
        </button>
        <span className="g-hint">{customThemes.length < CUSTOM_IDS.length ? t('newThemeFrom', shown) : t('themesFull', { n: CUSTOM_IDS.length })}</span>
      </div>
      {edited && <ThemeEditor theme={edited} onClose={() => setEditing(null)} key={edited.id} />}
      <div className="g-scroll g-themes" data-lenis-prevent tabIndex={-1}>
        {[...customThemes.map(customTheme), ...THEMES].map(({ id, name, colors }) => {
          const own = CUSTOM_IDS.includes(id)
          const on = themeIds.includes(id)
          return (
            <div className="g-theme" data-on={on ? '' : undefined} key={id}>
              <label>
                <input type="checkbox" name="themeIds" value={id} checked={on} onChange={(e) => pick(id, e.target.checked)} />
                <span className="g-swatch" style={{ background: colors.canvas }}>
                  {(['accent', 'text', 'muted', 'soft'] as const).map((token) => (
                    <i style={{ background: colors[token] }} key={token} />
                  ))}
                </span>
                <b>{name || '…'}</b>
              </label>
              <div className="g-theme-actions">
                <button
                  type="button"
                  className="g-link"
                  data-g="look-theme"
                  data-id={id}
                  aria-pressed={shownTheme === id}
                  aria-label={`${t('look')}: ${name}`}
                  onClick={() => showTheme(id)}
                >
                  {shownTheme === id ? t('looking') : t('look')}
                </button>
                {on && id === defaultThemeId && <span className="g-default">{t('isDefault')}</span>}
                {on && id !== defaultThemeId && (
                  <button
                    type="button"
                    className="g-link"
                    data-g="default-theme"
                    data-id={id}
                    aria-label={`${t('makeDefault')}: ${name}`}
                    onClick={(e) => {
                      keepFocus(e)
                      showTheme(null)
                      change({ defaultThemeId: id })
                    }}
                  >
                    {t('makeDefault')}
                  </button>
                )}
                {own && (
                  <>
                    <button type="button" className="g-link" data-g="edit-theme" data-id={id} aria-label={`${t('edit')}: ${name}`} onClick={() => open(id)}>
                      {t('edit')}
                    </button>
                    <button type="button" className="g-link g-risk" data-g="remove-theme" data-id={id} aria-label={t('remove', { name })} onClick={() => remove(id, name)}>
                      {t('removeTheme')}
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <FieldErrors field="themeIds" />
    </div>
  )
}
