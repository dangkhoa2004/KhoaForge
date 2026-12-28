import { memo, useMemo, useState } from 'react'
import { TEMPLATES } from '../../generator/catalog/library'
import { findItems, groupsOf, ITEMS, toggle } from '../../generator/search'
import type { Kind, LibraryItem } from '../../generator/types'
import { Icon } from '../icon'
import { Select, toOptions } from '../select'
import { useGenerator } from './context'
import { Bulk } from './controls'
import { Thumbnail } from './thumbnail'

interface ChoiceProps {
  item: LibraryItem
  type: 'radio' | 'checkbox'
  name: string
  checked: boolean
  theme: string
  // Text in the current language: that the design follows the theme, and the label of the button.
  themed: string
  lookLabel: string
  onPick: (id: string, on: boolean) => void
  onLook: (id: string) => void
}
const Choice = memo(function Choice({ item, type, name, checked, theme, themed, lookLabel, onPick, onLook }: ChoiceProps) {
  return (
    <div className="g-template">
      <label className="g-pick">
        <input type={type} name={name} value={item.id} checked={checked} onChange={(e) => onPick(item.id, e.target.checked)} />
        <span>
          <Thumbnail id={item.id} theme={theme} />
          <b>{item.name}</b>
          <small>
            {item.category}
            {item.themed && ' · ' + themed}
          </small>
        </span>
      </label>
      <button type="button" className="ib" data-g="look" data-id={item.id} aria-label={lookLabel} title={lookLabel} onClick={() => onLook(item.id)}>
        <Icon name="eye" size={18} />
      </button>
    </div>
  )
})
interface ListProps {
  kind: Kind
  found: LibraryItem[]
  chosen: string[]
  onPick: (id: string, on: boolean) => void
}
function List({ kind, found, chosen, onPick }: ListProps) {
  const { t, shownTheme, look } = useGenerator()
  if (!found.length)
    return (
      <p className="g-none" role="status">
        {t('noItems')}
      </p>
    )
  const single = kind === 'template'
  return (
    <div className="g-scroll g-templates" data-lenis-prevent tabIndex={-1} role={single ? 'radiogroup' : undefined} aria-label={single ? t('s2') : undefined}>
      {found.map((item) => (
        <Choice
          item={item}
          type={single ? 'radio' : 'checkbox'}
          name={single ? 'templateId' : 'selectedComponents'}
          checked={chosen.includes(item.id)}
          theme={shownTheme}
          themed={t('themed')}
          lookLabel={t('previewTemplate', item)}
          onPick={onPick}
          onLook={look}
          key={item.id}
        />
      ))}
    </div>
  )
}
function Find({ kind, query, onChange, children }: { kind: Kind; query: string; onChange: (query: string) => void; children?: React.ReactNode }) {
  const { t } = useGenerator()
  const label = t(`find_${kind}`)
  return (
    <div className="filters g-find">
      <input type="search" name={'find.' + kind} aria-label={label} placeholder={label} value={query} onChange={(e) => onChange(e.target.value)} />
      {children}
    </div>
  )
}

export function TemplateSection({ onPick }: { onPick: (id: string) => void }) {
  const { config, t } = useGenerator()
  const [query, setQuery] = useState('')
  const found = useMemo(() => findItems('template', { query, category: '' }), [query])
  return (
    <div id="g-template">
      <Find kind="template" query={query} onChange={setQuery} />
      <p className="g-status">
        {t('current')} <b>{TEMPLATES[config.templateId]?.name}</b>
      </p>
      <div id="g-list-template">
        <List kind="template" found={found} chosen={[config.templateId]} onPick={onPick} />
      </div>
    </div>
  )
}
const GROUPS = toOptions(groupsOf(ITEMS.component))
export function ComponentSection() {
  const { config, t, change } = useGenerator()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [only, setOnly] = useState(false)
  const chosen = config.selectedComponents
  const found = findItems('component', { query, category, only: only ? chosen : undefined })
  const [pick] = useState(() => (id: string, on: boolean) => change((c) => ({ selectedComponents: toggle(c.selectedComponents, id, on) })))
  return (
    <div id="g-component">
      <Find kind="component" query={query} onChange={setQuery}>
        <Select name="group.component" label={t('category')} value={category} options={[['', t('all')], ...GROUPS]} onChange={setCategory} />
      </Find>
      <div id="g-bulk-component">
        <Bulk
          kind="component"
          found={found.length}
          all={ITEMS.component.length}
          chosen={chosen.length}
          onAll={() => change({ selectedComponents: [...new Set([...chosen, ...found.map((x) => x.id)])] })}
          onNone={() => change({ selectedComponents: [] })}
        />
      </div>
      <label className="g-only">
        <input type="checkbox" name="only.component" checked={only} onChange={(e) => setOnly(e.target.checked)} /> {t('onlyChosen')}
      </label>
      <div id="g-list-component">
        <List kind="component" found={found} chosen={chosen} onPick={pick} />
      </div>
    </div>
  )
}
