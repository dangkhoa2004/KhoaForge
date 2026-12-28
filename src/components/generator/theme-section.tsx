import { TEMPLATES } from '../../generator/catalog/library'
import { THEME_IDS, THEMES } from '../../generator/catalog/themes'
import { toggle } from '../../generator/search'
import { toast } from '../../lib/feedback'
import { useGenerator } from './context'
import { Bulk, FieldErrors, keepFocus } from './controls'

export function ThemeSection() {
  const { config, t, change, shownTheme, showTheme } = useGenerator()
  const { themeIds, defaultThemeId } = config
  const n = themeIds.length
  const template = TEMPLATES[config.templateId]
  function pick(id: string, on: boolean) {
    const next = toggle(themeIds, id, on)
    if (!next.length) return toast(t('lastTheme'))
    if (on) showTheme(id)
    else if (shownTheme === id) showTheme(null)
    change({ themeIds: next, defaultThemeId: next.includes(defaultThemeId) ? defaultThemeId : next[0] })
  }
  return (
    <div id="g-theme">
      {/* A project always has one theme, so the default one stays. */}
      <Bulk
        kind="theme"
        found={THEMES.length}
        all={THEMES.length}
        chosen={n}
        least={1}
        onAll={() => change({ themeIds: [...THEME_IDS] })}
        onNone={() => change({ themeIds: [defaultThemeId] })}
      />
      <p className="g-status" role="status">
        {n > 1 ? t('manyThemes', { n }) : t('oneTheme')}
        {template && !template.themed && ' ' + t('ownPalette', template)}
      </p>
      <div className="g-scroll g-themes" data-lenis-prevent tabIndex={-1}>
        {THEMES.map(({ id, name, colors }) => {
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
                <b>{name}</b>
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
              </div>
            </div>
          )
        })}
      </div>
      <FieldErrors field="themeIds" />
    </div>
  )
}
