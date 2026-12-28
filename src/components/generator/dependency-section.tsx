import { useState, type KeyboardEvent } from 'react'
import { CATEGORIES, DEPENDENCIES, dependenciesOf } from '../../generator/catalog/dependencies'
import { FRAMEWORKS } from '../../generator/catalog/frameworks'
import type { TextKey } from '../../generator/i18n'
import { matchesWords, toggle } from '../../generator/search'
import type { Package } from '../../generator/types'
import { Button } from '../button'
import { Icon } from '../icon'
import { closeModal, Modal } from '../modal'
import { useGenerator } from './context'
import { Conflicts, depName, errorText, keepFocus } from './controls'

function PackageList({ title, packages = [] }: { title: string; packages?: Package[] }) {
  const { t } = useGenerator()
  if (!packages.length) return null
  const reason = (by: string) => (by === 'base' ? t('base') : by === 'bundle' ? t('auto') : depName(by))
  return (
    <div>
      <h4>
        {title} <small>{packages.length}</small>
      </h4>
      <ul>
        {packages.map(({ name, version, by }) => (
          <li key={name}>
            <code>{name}</code> <span>{version}</span> <small>{reason(by)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
export function DependencySection() {
  const { config, t, lang, resolution, warnings, change } = useGenerator()
  const [adding, setAdding] = useState(false)
  const framework = FRAMEWORKS[config.framework]
  const usesNpm = framework.packageManagers.length > 0
  return (
    <div id="g-dependency">
      {!usesNpm && <p className="g-hint">{t('noNpm', framework)}</p>}
      <div className="toolbar">
        <h3>{t('chosenDeps', { n: config.deps.length })}</h3>
        <Button icon="plus" data-g="deps" aria-haspopup="dialog" onClick={() => setAdding(true)}>
          {t('addDeps')}
        </Button>
      </div>
      {config.deps.length ? (
        <ul className="g-deps">
          {config.deps.map((id) => (
            <li key={id}>
              <div>
                <b>{depName(id)}</b>
                <small>{DEPENDENCIES[id]?.text[lang === 'vi' ? 0 : 1]}</small>
              </div>
              <button
                type="button"
                className="ib"
                data-g="drop"
                data-id={id}
                aria-label={t('remove', { name: depName(id) })}
                onClick={(e) => {
                  keepFocus(e)
                  change((c) => ({ deps: toggle(c.deps, id, false) }))
                }}
              >
                <Icon name="close" size={17} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="g-hint">{t('noDeps')}</p>
      )}
      <Conflicts />
      {warnings.map((warning) => (
        <p className="g-warning" key={warning.code}>
          <Icon name="warning" size={17} />
          {errorText(warning, t)}
        </p>
      ))}
      {usesNpm && (
        <details className="g-packages">
          <summary>{t('packages')}</summary>
          <PackageList title={t('runtime')} packages={resolution?.packages.prod} />
          <PackageList title={t('development')} packages={resolution?.packages.dev} />
        </details>
      )}
      {adding && <DependencyDialog onClose={() => setAdding(false)} />}
    </div>
  )
}
function DependencyDialog({ onClose }: { onClose: () => void }) {
  const { config, t, lang, change } = useGenerator()
  const [query, setQuery] = useState('')
  const found = dependenciesOf(config.framework).filter((id) => {
    const { name, keywords, text, category } = DEPENDENCIES[id]
    return matchesWords(query, [name, keywords, ...text, id, t(category as TextKey)].join(' '))
  })
  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const fields = [...e.currentTarget.querySelectorAll('input')]
    const at = fields.indexOf(document.activeElement as HTMLInputElement) + (e.key === 'ArrowDown' ? 1 : -1)
    fields[Math.max(0, Math.min(at, fields.length - 1))].focus()
  }
  return (
    <Modal label={t('addDeps')} className="g-modal" onClose={onClose}>
      <div className="g-dialog" onKeyDown={onKeyDown}>
        <div className="toolbar">
          <h2>{t('addDeps')}</h2>
          <button type="button" className="ib" data-do="close" aria-label={t('close')} onClick={closeModal}>
            <Icon name="close" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Icon name="search" size={18} />
          <input
            type="search"
            name="depQuery"
            className="grow py-3 bg-transparent"
            aria-label={t('searchDeps')}
            placeholder={t('searchDeps')}
            autoComplete="off"
            data-autofocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="g-dep-list" id="g-dep-list">
          {!found.length && (
            <p className="g-none" role="status">
              {t('noMatch')}
            </p>
          )}
          {CATEGORIES.map((category) => {
            const own = found.filter((id) => DEPENDENCIES[id].category === category)
            if (!own.length) return null
            return (
              <fieldset key={category}>
                <legend>{t(category as TextKey)}</legend>
                {own.map((id) => (
                  <label className="result" key={id}>
                    <input
                      type="checkbox"
                      name="deps"
                      value={id}
                      checked={config.deps.includes(id)}
                      onChange={(e) => change({ deps: toggle(config.deps, id, e.target.checked) })}
                    />
                    <span>
                      <b>{DEPENDENCIES[id].name}</b>
                      <small>{DEPENDENCIES[id].text[lang === 'vi' ? 0 : 1]}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )
          })}
        </div>
        <div id="g-dep-foot" tabIndex={-1}>
          <Conflicts />
          <div className="toolbar">
            <span role="status">{t('chosenDeps', { n: config.deps.length })}</span>
            <button type="button" className="pill pill-main" data-do="close" onClick={closeModal}>
              {t('done')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
