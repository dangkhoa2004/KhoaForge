import { memo, useMemo, useState } from 'react'
import { ICON_COLORS, ICON_SIZES, ICON_STROKES } from '../../generator/catalog/icons'
import { iconOf, ICONS } from '../../generator/catalog/library'
import { themeOf } from '../../generator/catalog/themes'
import { findIcons, groupsOf, toggle } from '../../generator/search'
import type { Config } from '../../generator/types'
import type { IconRecord } from '../../lib/types'
import { ColorField } from '../color-field'
import { Glyph, Icon } from '../icon'
import { Select, toOptions } from '../select'
import { useGenerator } from './context'
import { Bulk, keepFocus, pairs, SelectField } from './controls'

// A badge cannot keep an icon that is no longer part of the project.
export const withIcons = (selectedIcons: string[], { badgeOptions }: Config): Partial<Config> => ({
  selectedIcons,
  badgeOptions: Object.fromEntries(Object.entries(badgeOptions).map(([id, o]) => [id, selectedIcons.includes(o.icon) ? o : { ...o, icon: '' }])),
})
interface IconChoiceProps {
  icon: IconRecord
  stroke: number
  on: boolean
  onToggle: (name: string) => void
}
const IconChoice = memo(function IconChoice({ icon: { name, path }, stroke, on, onToggle }: IconChoiceProps) {
  return (
    <button type="button" className="ib" data-g="icon" data-id={name} aria-pressed={on} aria-label={name} title={name} onClick={() => onToggle(name)}>
      <Glyph path={path} size={22} stroke={stroke} />
    </button>
  )
})
const GROUPS = toOptions(groupsOf(ICONS))
const SHOWN = 24

interface IconSectionProps {
  onDownload: (single?: string) => void
}
export function IconSection({ onDownload }: IconSectionProps) {
  const { config, t, change } = useGenerator()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [everything, setEverything] = useState(false)
  const found = useMemo(() => findIcons({ query, category }), [query, category])
  const [switchIcon] = useState(() => (name: string) => change((c) => withIcons(toggle(c.selectedIcons, name), c)))
  const { selectedIcons, iconSize, iconStroke, iconColor } = config
  const on = new Set(selectedIcons)
  const custom = !ICON_COLORS.includes(iconColor)
  const n = selectedIcons.length
  const { colors } = themeOf(config.defaultThemeId, config.customThemes)
  const color = iconColor === 'accent' || iconColor === 'muted' ? colors[iconColor] : iconColor === 'currentColor' ? colors.text : iconColor
  return (
    <div id="g-icon">
      <div className="filters g-find">
        <input type="search" name="iconQuery" aria-label={t('searchIcons')} placeholder={t('searchIcons')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select name="iconCategory" label={t('category')} value={category} options={[['', t('all')], ...GROUPS]} onChange={setCategory} />
      </div>
      <div id="g-bulk-icon">
        <Bulk
          kind="icon"
          found={found.length}
          all={ICONS.length}
          chosen={n}
          onAll={() => change((c) => withIcons([...new Set([...c.selectedIcons, ...found.map((x) => x.name)])], c))}
          onNone={() => change((c) => withIcons([], c))}
        />
      </div>
      <div id="g-icon-grid">
        {found.length ? (
          <div className="g-icons" tabIndex={-1}>
            {found.map((icon) => (
              <IconChoice icon={icon} stroke={iconStroke} on={on.has(icon.name)} onToggle={switchIcon} key={icon.name} />
            ))}
          </div>
        ) : (
          <p className="g-none" role="status">
            {t('noIcons')}
          </p>
        )}
      </div>
      <div className="g-options">
        <SelectField name="iconSize" label={t('size')} options={ICON_SIZES.map((x) => [String(x), x + ' px'])} value={String(iconSize)} onChange={(x) => change({ iconSize: Number(x) })} />
        <SelectField name="iconStroke" label={t('stroke')} options={ICON_STROKES.map((x) => [String(x), String(x)])} value={String(iconStroke)} onChange={(x) => change({ iconStroke: Number(x) })} />
        <SelectField
          name="iconColor"
          label={t('color')}
          options={[['currentColor', t('textColor')], ...pairs(['accent', 'muted', 'custom'], t)]}
          value={custom ? 'custom' : iconColor}
          onChange={(x) => change({ iconColor: x === 'custom' ? '#7c3aed' : x })}
        />
        {custom && (
          <label className="field">
            {t('customColor')}
            <ColorField name="iconCustom" value={iconColor} onChange={(x) => change({ iconColor: x })} />
          </label>
        )}
      </div>
      <div id="g-icon-chosen">
        {n > 0 && (
          <>
            <h3>{t('chosenIcons', { n })}</h3>
            <ul className="g-chosen">
              {(everything ? selectedIcons : selectedIcons.slice(0, SHOWN)).map((name) => (
                <li key={name}>
                  <span className="g-tile" style={{ background: colors.canvas }}>
                    <Glyph path={iconOf.get(name)!.path} size={iconSize} stroke={iconStroke} color={color} />
                  </span>
                  <span>{name}</span>
                  <button type="button" className="ib" data-g="svg" data-id={name} aria-label={t('getSvg', { name })} title={t('getSvg', { name })} onClick={() => onDownload(name)}>
                    <Icon name="download" size={16} />
                  </button>
                  <button
                    type="button"
                    className="ib"
                    data-g="icon"
                    data-id={name}
                    aria-label={t('remove', { name })}
                    title={t('remove', { name })}
                    onClick={(e) => {
                      keepFocus(e)
                      switchIcon(name)
                    }}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </li>
              ))}
            </ul>
            {n > SHOWN && (
              <button type="button" className="chip pill-quiet" data-g="all-icons" aria-expanded={everything} onClick={() => setEverything(!everything)}>
                {everything ? t('less') : t('moreOf', { n: n - SHOWN })}
              </button>
            )}
          </>
        )}
        <div className="g-get">
          <button type="button" className="chip" data-g="get-icons" disabled={!n} aria-describedby={n ? undefined : 'g-need-icon'} onClick={() => onDownload(n === 1 ? selectedIcons[0] : undefined)}>
            <Icon name="download" size={16} />
            {n === 1 ? t('downloadIcon') : t('downloadIcons')}
          </button>
          {!n && (
            <span className="g-hint" id="g-need-icon">
              {t('needIcon')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
