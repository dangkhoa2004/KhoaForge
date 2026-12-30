import { CUSTOM_COLORS, FONTS, fixColors, RADII, weakPairs } from '../../generator/catalog/themes'
import { LIMITS } from '../../generator/core/validate'
import type { TextKey } from '../../generator/i18n'
import type { CustomTheme, FontId } from '../../generator/types'
import { ColorField } from '../color-field'
import { Icon } from '../icon'
import { useGenerator } from './context'
import { Choices, SelectField } from './controls'

const FONT_IDS = Object.keys(FONTS) as FontId[]
// The preview shows every change at once, because the theme that is being edited is the shown one.
export function ThemeEditor({ theme, onClose }: { theme: CustomTheme; onClose: () => void }) {
  const { t, change } = useGenerator()
  const edit = (next: (theme: CustomTheme) => Partial<CustomTheme>) =>
    change((c) => ({ customThemes: c.customThemes.map((x) => (x.id === theme.id ? { ...x, ...next(x) } : x)) }))
  const weak = weakPairs(theme.colors)
  return (
    <fieldset className="g-editor" id="g-theme-editor">
      <legend>{t('editTheme')}</legend>
      <label className="field">
        {t('themeName')}
        <input name="theme.name" value={theme.name} maxLength={LIMITS.themeName} autoComplete="off" aria-describedby="g-error-themeIds" aria-invalid={!theme.name.trim() || undefined} onChange={({ target }) => edit(() => ({ name: target.value }))} />
      </label>
      <div className="g-colors">
        {CUSTOM_COLORS.map((color) => (
          <label className="field" key={color}>
            {t(`color_${color}`)}
            <ColorField name={'theme.' + color} label={t(`color_${color}`)} value={theme.colors[color]} onChange={(value) => edit((x) => ({ colors: { ...x.colors, [color]: value } }))} />
          </label>
        ))}
      </div>
      <Choices
        name="theme.radius"
        label={t('radius')}
        options={RADII.map((r) => [String(r), t(`radius_${String(r).replace('.', '')}` as TextKey)] as const)}
        value={String(theme.radius)}
        onChange={(radius) => edit(() => ({ radius: Number(radius) }))}
      />
      <SelectField name="theme.font" label={t('font')} options={FONT_IDS.map((id) => [id, t(`font_${id}`)])} value={theme.font} onChange={(font) => edit(() => ({ font: font as FontId }))} />
      <div className="g-contrast" role="status">
        {weak.length ? (
          <>
            <p>
              <Icon name="warning" size={17} />
              {t('weak')}
            </p>
            <ul>
              {weak.map(({ color, surface, ratio, least }) => (
                <li key={color + surface}>
                  <i style={{ background: theme.colors[surface], color: theme.colors[color] }} aria-hidden="true">
                    Aa
                  </i>
                  {t('weakPair', { color: t(`color_${color}`), surface: t(`color_${surface}`), ratio: (Math.floor(ratio * 10) / 10).toFixed(1), least })}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            <Icon name="check" size={17} />
            {t('contrastOk')}
          </p>
        )}
      </div>
      <div className="g-get">
        {weak.length > 0 && (
          <button
            type="button"
            className="chip"
            data-g="fix-colors"
            onClick={() => {
              edit((x) => ({ colors: fixColors(x.colors) }))
              document.getElementById('g-theme-done')?.focus()
            }}
          >
            {t('fixColors')}
          </button>
        )}
        <button type="button" className="chip pill-main" id="g-theme-done" onClick={onClose}>
          {t('done')}
        </button>
      </div>
    </fieldset>
  )
}
