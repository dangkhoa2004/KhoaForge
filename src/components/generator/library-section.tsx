import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { findItems, groupsOf, ITEMS, toggle } from '../../generator/search'
import type { Kind, LibraryItem, Theme } from '../../generator/types'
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
  theme: Theme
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
  // The name of the inputs.
  name: string
  found: LibraryItem[]
  chosen: string[]
  onPick: (id: string, on: boolean) => void
}
export function List({ kind, name, found, chosen, onPick }: ListProps) {
  const { t, theme, look } = useGenerator()
  // Cards only draw again when they change, so they get functions that stay the same.
  const latest = useRef(onPick)
  useEffect(() => {
    latest.current = onPick
  })
  const pick = useCallback((id: string, on: boolean) => latest.current(id, on), [])
  const show = useCallback((id: string) => look(id, name === 'blocks'), [look, name])
  if (!found.length)
    return (
      <p className="g-none" role="status">
        {t('noItems')}
      </p>
    )
  const single = kind === 'template'
  return (
    <div className="g-scroll g-templates" data-lenis-prevent tabIndex={-1} role={single ? 'radiogroup' : undefined} aria-label={single ? t('designTemplate') : undefined}>
      {found.map((item) => (
        <Choice
          item={item}
          type={single ? 'radio' : 'checkbox'}
          name={name}
          checked={chosen.includes(item.id)}
          theme={theme}
          themed={t('themed')}
          lookLabel={t('previewTemplate', item)}
          onPick={pick}
          onLook={show}
          key={item.id}
        />
      ))}
    </div>
  )
}
export function Find({ kind, name, query, onChange, children }: { kind: Kind; name: string; query: string; onChange: (query: string) => void; children?: React.ReactNode }) {
  const { t } = useGenerator()
  const label = t(`find_${kind}`)
  return (
    <div className="filters g-find">
      <input type="search" name={name} aria-label={label} placeholder={label} value={query} onChange={(e) => onChange(e.target.value)} />
      {children}
    </div>
  )
}

const GROUPS = toOptions(groupsOf(ITEMS.component))
interface ComponentFindProps {
  name: string
  query: string
  category: string
  onQuery: (query: string) => void
  onCategory: (category: string) => void
}
export function ComponentFind({ name, query, category, onQuery, onCategory }: ComponentFindProps) {
  const { t } = useGenerator()
  return (
    <Find kind="component" name={'find.' + name} query={query} onChange={onQuery}>
      <Select name={'group.' + name} label={t('category')} value={category} options={[['', t('all')], ...GROUPS]} onChange={onCategory} />
    </Find>
  )
}
export function ComponentSection() {
  const { config, t, change } = useGenerator()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [only, setOnly] = useState(false)
  const chosen = config.selectedComponents
  const found = findItems('component', { query, category, only: only ? chosen : undefined })
  return (
    <div id="g-component">
      <ComponentFind name="component" query={query} category={category} onQuery={setQuery} onCategory={setCategory} />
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
        <List kind="component" name="selectedComponents" found={found} chosen={chosen} onPick={(id, on) => change((c) => ({ selectedComponents: toggle(c.selectedComponents, id, on) }))} />
      </div>
    </div>
  )
}
