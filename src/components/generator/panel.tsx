import { useState, type KeyboardEvent } from 'react'
import { themeOf } from '../../generator/catalog/themes'
import type { ProjectFile } from '../../generator/types'
import { Icon } from '../icon'
import { useGenerator } from './context'
import { DEVICES, LivePreview, type Device, type PreviewPage } from './live-preview'
import { SourceView } from './source-view'

const TABS = [['preview', 's8'], ['source', 's9']] as const
interface PanelProps {
  files: ProjectFile[] | null
  page: PreviewPage
  // The library page only exists when something was selected next to the template.
  showcase: boolean
  onPage: (page: PreviewPage) => void
}
export function Panel({ files, page, showcase, onPage }: PanelProps) {
  const { config, t, shownTheme, theme, showTheme, look } = useGenerator()
  const [tab, setTab] = useState<'preview' | 'source'>('preview')
  const [collapsed, setCollapsed] = useState(false)
  const [device, setDevice] = useState<Device>(() => (innerWidth < 640 ? 'phone' : 'desktop'))
  const { themeIds, defaultThemeId, customThemes, pages } = config
  const listedPages: PreviewPage[] = [...pages.keys(), ...(showcase ? (['library'] as const) : [])]
  // Thirty dots would push everything else away, so the bar shows a few and the switcher all.
  const listed = [...new Set([shownTheme, defaultThemeId, ...themeIds])].slice(0, 5)
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const next = tab === 'preview' ? 'source' : 'preview'
    show(next)
    document.getElementById('g-tab-' + next)?.focus()
  }
  function show(next: 'preview' | 'source') {
    setTab(next)
    setCollapsed(false)
  }
  const collapse = collapsed ? t('show') : t('hide')
  return (
    <section className="g-panel box" aria-label={t('view')} data-collapsed={collapsed ? '' : undefined}>
      <div className="g-panel-head">
        <div className="g-tabs" role="tablist" aria-label={t('view')} onKeyDown={onKeyDown}>
          {TABS.map(([id, key]) => (
            <button
              type="button"
              role="tab"
              id={'g-tab-' + id}
              aria-controls={'g-' + id}
              aria-selected={tab === id}
              tabIndex={tab === id ? 0 : -1}
              key={id}
              onClick={() => show(id)}
            >
              {t(key)}
            </button>
          ))}
        </div>
        <button type="button" className="ib" id="g-collapse" aria-expanded={!collapsed} aria-label={collapse} title={collapse} onClick={() => setCollapsed(!collapsed)}>
          <Icon name="down" size={18} />
        </button>
      </div>
      <div id="g-preview" role="tabpanel" aria-labelledby="g-tab-preview" hidden={tab !== 'preview' || collapsed}>
        <div id="g-preview-bar">
          <div className="g-dots" role="group" aria-label={t('previewTheme')}>
            {listed.map((id) => themeOf(id, customThemes)).map(({ id, name, colors }) => (
              <button type="button" data-g="look-theme" data-id={id} aria-pressed={id === shownTheme} aria-label={name} title={name} key={id} onClick={() => showTheme(id)}>
                <i style={{ background: `linear-gradient(135deg,${colors.canvas} 50%,${colors.accent} 50%)` }} />
              </button>
            ))}
          </div>
          <p className="g-hint" role="status">
            {t('previewing', theme)}
            {shownTheme !== defaultThemeId && ' · ' + t('defaultIs', themeOf(defaultThemeId, customThemes))}
          </p>
          <div className="segment g-pages" role="radiogroup" aria-label={t('page')} hidden={listedPages.length < 2}>
            {listedPages.map((id) => (
              <label key={id}>
                <input type="radio" name="page" value={id} checked={page === id} onChange={() => onPage(id)} />
                <span>{id === 'library' ? t('page_library') : pages[id].name || '…'}</span>
              </label>
            ))}
          </div>
          <div className="g-devices" role="group" aria-label={t('device')}>
            {(Object.keys(DEVICES) as Device[]).map((id) => (
              <button type="button" className="ib" data-g="device" data-id={id} aria-pressed={device === id} aria-label={t(id)} title={t(id)} key={id} onClick={() => setDevice(id)}>
                <Icon name={id === 'phone' ? 'mobile' : 'desktop'} size={18} />
              </button>
            ))}
            <button type="button" className="ib" data-g="look" data-id="" aria-label={t('expand')} title={t('expand')} onClick={() => look('')}>
              <Icon name="expand" size={18} />
            </button>
          </div>
        </div>
        <LivePreview page={page} device={device} onPage={onPage} />
      </div>
      <div id="g-source" role="tabpanel" aria-labelledby="g-tab-source" hidden={tab !== 'source' || collapsed}>
        {tab === 'source' && <SourceView files={files} />}
      </div>
    </section>
  )
}
