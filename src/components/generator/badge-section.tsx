import { useLayoutEffect, useRef } from 'react'
import { BADGES, badgeOf, SHAPES, SIZES, TONES } from '../../generator/catalog/badges'
import { iconOf } from '../../generator/catalog/library'
import { themeOf } from '../../generator/catalog/themes'
import { htmlBadge } from '../../generator/generators/badge'
import { badgesCss, themesCss } from '../../generator/generators/styles'
import type { BadgeOptions } from '../../generator/types'
import { Icon } from '../icon'
import { useGenerator } from './context'
import { Bulk, pairs, SelectField } from './controls'

const HOST = '.icon{stroke-width:2}:host{display:inline-flex;max-width:100%;padding:8px;border-radius:10px;background:var(--canvas);font-family:system-ui,sans-serif}'
// Drawn in a shadow root, with the same HTML and CSS that the project gets.
function BadgeDrawing({ id }: { id: string }) {
  const { badgeOptions, shownTheme } = useGenerator()
  const host = useRef<HTMLSpanElement>(null)
  const { defaults, look } = badgeOf(id)
  const options = { ...defaults, ...badgeOptions[id] }
  const css = themesCss({ defaultTheme: themeOf(shownTheme) }).replace(':root', ':host') + badgesCss() + HOST
  const html = `<style>${css}</style>${htmlBadge({ ...options, look, icon: iconOf.get(options.icon) })}`
  useLayoutEffect(() => {
    const root = host.current!.shadowRoot ?? host.current!.attachShadow({ mode: 'open' })
    root.innerHTML = html
  }, [html])
  return <span className="g-badge" data-badge={id} ref={host} />
}
function Options({ id }: { id: string }) {
  const { config, t, change, badgeOptions } = useGenerator()
  const options = badgeOptions[id]
  if (!options) return null
  // What was typed, before validation trims it.
  const text = config.badgeOptions[id]?.text ?? options.text
  const set = (key: keyof BadgeOptions) => (value: string) =>
    change((c) => ({ badgeOptions: { ...c.badgeOptions, [id]: { ...options, ...c.badgeOptions[id], [key]: value } } }))
  const field = (key: keyof BadgeOptions) => ({ name: `badge.${id}.${key}`, value: options[key], onChange: set(key) })
  return (
    <fieldset>
      <legend>{badgeOf(id).name}</legend>
      <BadgeDrawing id={id} />
      <div className="g-options">
        <label className="field">
          {t('badgeText')}
          <input name={`badge.${id}.text`} maxLength={30} value={text} autoComplete="off" onChange={(e) => set('text')(e.target.value)} />
        </label>
        <SelectField label={t('tone')} options={pairs(TONES, t)} {...field('tone')} />
        <SelectField label={t('size')} options={pairs(SIZES, t)} {...field('size')} />
        <SelectField label={t('shape')} options={pairs(SHAPES, t)} {...field('shape')} />
        {config.selectedIcons.length > 0 && (
          <SelectField label={t('icon')} options={[['', t('noIcon')], ...config.selectedIcons.map((x) => [x, x] as const)]} {...field('icon')} />
        )}
      </div>
    </fieldset>
  )
}
export function BadgeSection({ onDownload }: { onDownload: () => void }) {
  const { config, t, change } = useGenerator()
  const chosen = config.selectedBadges
  // The project lists badges in the order of the catalog.
  const pick = (id: string, on: boolean) => change((c) => ({ selectedBadges: BADGES.map((b) => b.id).filter((x) => (x === id ? on : c.selectedBadges.includes(x))) }))
  return (
    <div id="g-badge">
      <Bulk
        kind="badge"
        found={BADGES.length}
        all={BADGES.length}
        chosen={chosen.length}
        onAll={() => change({ selectedBadges: BADGES.map((b) => b.id) })}
        onNone={() => change({ selectedBadges: [] })}
      />
      <div className="g-badges">
        {BADGES.map(({ id, name }) => (
          <label className="g-pick" key={id}>
            <input type="checkbox" name="selectedBadges" value={id} checked={chosen.includes(id)} onChange={(e) => pick(id, e.target.checked)} />
            <span>
              <BadgeDrawing id={id} />
              <small>{name}</small>
            </span>
          </label>
        ))}
      </div>
      {chosen.length > 0 && (
        <>
          <h3>{t('customise')}</h3>
          {!config.selectedIcons.length && <p className="g-hint">{t('needIconFirst')}</p>}
          <div className="g-badge-options">
            {chosen.map((id) => (
              <Options id={id} key={id} />
            ))}
          </div>
        </>
      )}
      <div className="g-get">
        <button type="button" className="chip" data-g="get-badges" disabled={!chosen.length} aria-describedby={chosen.length ? undefined : 'g-need-badge'} onClick={onDownload}>
          <Icon name="download" size={16} />
          {t('downloadBadges')}
        </button>
        {!chosen.length && (
          <span className="g-hint" id="g-need-badge">
            {t('needBadge')}
          </span>
        )}
      </div>
    </div>
  )
}
