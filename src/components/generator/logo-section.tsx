import { memo, useMemo, useState } from 'react'
import { findLogos, logoOf, LOGOS, LOGOS_BY_TAB, type LogoCatalogEntry } from '../../generator/catalog/logos'
import { toggle } from '../../generator/search'
import { DEV_CATEGORIES, FLAG_GROUPS, LOGO_TABS, LOGOS_COUNTS, type LogoTab } from '../../lib/logos'
import { Icon } from '../icon'
import { Select, toOptions, type Option } from '../select'
import { useGenerator } from './context'
import { keepFocus } from './controls'

const STEP = 48
const SHOWN = 24

interface LogoChoiceProps {
  logo: LogoCatalogEntry
  on: boolean
  onToggle: (key: string) => void
}
const LogoChoice = memo(function LogoChoice({ logo, on, onToggle }: LogoChoiceProps) {
  return (
    <button
      type="button"
      className="g-logo-item"
      data-g="logo"
      data-id={logo.key}
      aria-pressed={on}
      title={`${logo.name}${logo.subtitle ? ' · ' + logo.subtitle : ''}`}
      onClick={() => onToggle(logo.key)}
    >
      <span className="g-logo-box" style={logo.bg ? { background: logo.bg } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- external SVG/PNG assets from jsDelivr */}
        <img src={logo.url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      </span>
      <span className="g-logo-name">{logo.name}</span>
    </button>
  )
})

const BRAND_GROUPS: Option[] = toOptions([...new Set(LOGOS_BY_TAB.brands.map((b) => b.category))].sort((a, b) => a.localeCompare(b)))
const DEV_GROUPS: Option[] = DEV_CATEGORIES.map((c) => [c.slug, c.name])
const FLAG_GROUP_OPTIONS: Option[] = Object.entries(FLAG_GROUPS)

export function LogoSection({ onDownload }: { onDownload: () => void }) {
  const { config, t, change } = useGenerator()
  const [tab, setTab] = useState<LogoTab>('brands')
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [limit, setLimit] = useState(STEP)
  const [everything, setEverything] = useState(false)

  const groups = tab === 'brands' ? BRAND_GROUPS : tab === 'dev' ? DEV_GROUPS : tab === 'flags' ? FLAG_GROUP_OPTIONS : []
  const activeGroup = groups.some(([id]) => id === group) ? group : ''
  const found = useMemo(() => findLogos({ tab, query, group: activeGroup }), [tab, query, activeGroup])
  const visible = found.slice(0, limit)

  const selected = config.selectedLogos
  const on = new Set(selected)
  const n = selected.length

  const [switchLogo] = useState(() => (key: string) => change((c) => ({ selectedLogos: toggle(c.selectedLogos, key) })))

  function selectTab(next: LogoTab) {
    setTab(next)
    setQuery('')
    setGroup('')
    setLimit(STEP)
  }

  return (
    <div id="g-logo">
      <div className="g-logo-tabs" role="tablist" aria-label={t('s7_logos')}>
        {LOGO_TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="chip"
            aria-selected={tab === id}
            data-g="logo-tab"
            data-id={id}
            onClick={() => selectTab(id)}
          >
            {t(`logoTab_${id}`)} <small>{LOGOS_COUNTS[id]}</small>
          </button>
        ))}
      </div>

      <div className="filters g-find">
        <input
          type="search"
          name="logoQuery"
          aria-label={t('searchLogos')}
          placeholder={t('searchLogos')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(STEP)
          }}
        />
        {groups.length > 0 && (
          <Select
            name="logoGroup"
            label={t('category')}
            value={activeGroup}
            options={[['', t('all')], ...groups]}
            onChange={(next) => {
              setGroup(next)
              setLimit(STEP)
            }}
          />
        )}
      </div>

      <div className="g-bulk" id="g-bulk-logo">
        <span role="status">{t('chosenOf', { n, all: LOGOS.length })}</span>
        <button
          type="button"
          className="chip pill-quiet"
          data-g="none"
          data-id="logo"
          disabled={!n}
          onClick={() => change({ selectedLogos: [] })}
        >
          {t('clear')}
        </button>
      </div>

      <div id="g-logo-grid">
        {visible.length ? (
          <>
            <div className="g-logos" tabIndex={-1}>
              {visible.map((logo) => (
                <LogoChoice key={logo.key} logo={logo} on={on.has(logo.key)} onToggle={switchLogo} />
              ))}
            </div>
            {found.length > visible.length && (
              <button type="button" className="chip pill-quiet mt-3" onClick={() => setLimit((v) => v + STEP)}>
                {t('moreLogos', { n: found.length - visible.length })}
              </button>
            )}
          </>
        ) : (
          <p className="g-none" role="status">
            {t('noLogos')}
          </p>
        )}
      </div>

      <div id="g-logo-chosen">
        {n > 0 && (
          <>
            <h3>{t('chosenLogos', { n })}</h3>
            <ul className="g-chosen">
              {(everything ? selected : selected.slice(0, SHOWN)).map((key) => {
                const item = logoOf.get(key)
                if (!item) return null
                return (
                  <li key={key}>
                    <span className="g-tile g-logo-tile" style={item.bg ? { background: item.bg } : undefined}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- external SVG/PNG assets from jsDelivr */}
                      <img src={item.url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                    </span>
                    <span>{item.name}</span>
                    <button
                      type="button"
                      className="ib"
                      data-g="logo"
                      data-id={key}
                      aria-label={t('remove', { name: item.name })}
                      title={t('remove', { name: item.name })}
                      onClick={(e) => {
                        keepFocus(e)
                        switchLogo(key)
                      }}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </li>
                )
              })}
            </ul>
            {n > SHOWN && (
              <button type="button" className="chip pill-quiet" data-g="all-logos" aria-expanded={everything} onClick={() => setEverything(!everything)}>
                {everything ? t('less') : t('moreLogos', { n: n - SHOWN })}
              </button>
            )}
          </>
        )}
        <div className="g-get">
          <button type="button" className="chip" data-g="get-logos" disabled={!n} aria-describedby={n ? undefined : 'g-need-logo'} onClick={onDownload}>
            <Icon name="download" size={16} />
            {t('downloadLogos')}
          </button>
          {!n && (
            <span className="g-hint" id="g-need-logo">
              {t('needLogo')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
