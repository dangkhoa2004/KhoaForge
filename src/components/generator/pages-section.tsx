import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { COMPONENTS, TEMPLATES } from '../../generator/catalog/library'
import { movePages } from '../../generator/core/edits'
import { LIMITS, slugify } from '../../generator/core/validate'
import { LANGUAGE_NAMES } from '../../generator/generators/site'
import { findItems, toggle } from '../../generator/search'
import type { Page } from '../../generator/types'
import { ask } from '../../lib/feedback'
import { IconButton } from '../button'
import { Icon } from '../icon'
import { useGenerator } from './context'
import { Choices, errorText, keepFocus } from './controls'
import { ComponentFind, Find, List } from './library-section'

const moved = <T,>(list: T[], from: number, to: number) => list.toSpliced(from, 1).toSpliced(to, 0, list[from])

// `index` is the page that is being edited, which is also the one in the preview.
export function PagesSection({ index, onIndex }: { index: number; onIndex: (index: number) => void }) {
  const { config, t, errors, change } = useGenerator()
  const { pages } = config
  const page = pages[index]
  // The template that comes back when someone leaves the builder again.
  const lastTemplate = useRef('saas-landing')
  const edit = (patch: Partial<Page>) => change((c) => ({ pages: c.pages.map((p, i) => (i === index ? { ...p, ...patch } : p)) }))
  const problems = errors.filter((e) => e.field === 'pages')
  const own = problems.filter((e) => e.params?.index === index || e.params?.index === undefined)
  const wrong = (codes: RegExp) => own.some((e) => codes.test(e.code)) || undefined

  function add() {
    // The first free number, so a new page is valid at once.
    let n = pages.length + 1
    while (pages.some((p) => p.path === 'page-' + n || p.name === t('pageN', { n }))) n++
    change({ pages: [...pages, { path: 'page-' + n, name: t('pageN', { n }), templateId: 'field-notes', blocks: [] }] })
    onIndex(pages.length)
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[name="page.name"]')?.select())
  }
  async function remove() {
    if (!(await ask(t('removePageAsk', page), { detail: t('removePageDetail'), yes: t('removePage'), no: t('cancel'), danger: true }))) return
    change((c) => ({ pages: c.pages.toSpliced(index, 1), edits: movePages(c.edits, (i) => (i === index ? null : i > index ? i - 1 : i)) }), { whole: true })
    onIndex(index - 1)
  }
  function move(to: number) {
    const order = moved([...pages.keys()], index, to)
    change((c) => ({ pages: moved(c.pages, index, to), edits: movePages(c.edits, (i) => order.indexOf(i)) }), { whole: true })
    onIndex(to)
  }
  function rename(name: string) {
    // The address follows the name until someone writes one.
    const follows = index > 0 && (page.path === slugify(page.name) || /^page-\d+$/.test(page.path))
    const path = slugify(name).slice(0, LIMITS.path)
    edit({ name, ...(follows && path && { path }) })
  }
  return (
    <div id="g-pages">
      <div className="g-page-list" role="group" aria-label={t('pages')}>
        {pages.map((p, i) => (
          // The order is all that tells unfinished pages apart.
          <button type="button" className="chip" data-g="page" data-id={i} aria-pressed={i === index} data-bad={problems.some((e) => e.params?.index === i) ? '' : undefined} key={i} onClick={() => onIndex(i)}>
            {p.name || '…'} <small>/{p.path}</small>
          </button>
        ))}
        <button type="button" className="chip" data-g="add-page" disabled={pages.length >= LIMITS.pages} onClick={add}>
          <Icon name="plus" size={16} />
          {t('addPage')}
        </button>
      </div>
      <div className="g-two g-page">
        <label className="field">
          {t('pageName')}
          <input name="page.name" value={page.name} maxLength={LIMITS.pageName} autoComplete="off" aria-describedby="g-error-pages" aria-invalid={wrong(/Name$/)} onChange={(e) => rename(e.target.value)} />
        </label>
        {index > 0 && (
          <label className="field">
            {t('pagePath')}
            <input name="page.path" value={page.path} maxLength={LIMITS.path} autoComplete="off" spellCheck={false} aria-describedby="g-error-pages" aria-invalid={wrong(/path$/i)} onChange={(e) => edit({ path: e.target.value.replace(/^\/+/, '') })} />
          </label>
        )}
        {config.siteLanguages.length > 1 && (
          <label className="field">
            {t('pageTranslation', { language: LANGUAGE_NAMES[config.siteLanguages[1]] })}
            <input name="page.translation" value={page.translation ?? ''} placeholder={page.name} maxLength={LIMITS.pageName} autoComplete="off" onChange={(e) => edit({ translation: e.target.value })} />
          </label>
        )}
        <label className="field g-wide">
          {t('pageDescription')}
          <input name="page.description" value={page.description ?? ''} placeholder={config.description} maxLength={LIMITS.about} autoComplete="off" onChange={(e) => edit({ description: e.target.value })} />
        </label>
      </div>
      {index > 0 && (
        <div className="g-get">
          <IconButton icon="back" size={18} data-g="page-earlier" label={t('pageEarlier')} disabled={index === 1} onClick={() => move(index - 1)} />
          <IconButton icon="arrow" size={18} data-g="page-later" label={t('pageLater')} disabled={index === pages.length - 1} onClick={() => move(index + 1)} />
          <button type="button" className="chip pill-risk" data-g="remove-page" onClick={remove}>
            <Icon name="trash" size={16} />
            {t('removePage')}
          </button>
        </div>
      )}
      <p className="g-error" id="g-error-pages" hidden={!own.length}>
        {own.map((problem) => (
          <span key={problem.code}>
            {errorText(problem, t)}{' '}
            {problem.code === 'path' && !!problem.params?.slug && (
              <button type="button" className="g-link" data-g="page-slug" onClick={() => edit({ path: problem.params!.slug as string })}>
                {t('e_useSlug', problem.params)}
              </button>
            )}
          </span>
        ))}
      </p>
      <div className="g-design">
        <Choices
          name="design"
          label={t('design')}
          options={[['template', t('designTemplate')], ['blocks', t('designBlocks')]] as const}
          value={page.templateId ? 'template' : 'blocks'}
          onChange={(kind) => {
            if (page.templateId) lastTemplate.current = page.templateId
            edit({ templateId: kind === 'blocks' ? '' : lastTemplate.current })
          }}
        />
      </div>
      {page.templateId ? <TemplatePicker value={page.templateId} onPick={(templateId) => edit({ templateId })} /> : <Builder blocks={page.blocks} index={index} />}
    </div>
  )
}

function TemplatePicker({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const { t } = useGenerator()
  const [query, setQuery] = useState('')
  const found = useMemo(() => findItems('template', { query, category: '' }), [query])
  return (
    <div id="g-template">
      <Find kind="template" name="find.template" query={query} onChange={setQuery} />
      <p className="g-status">
        {t('current')} <b>{TEMPLATES[value]?.name}</b>
      </p>
      <div id="g-list-template">
        <List kind="template" name="templateId" found={found} chosen={[value]} onPick={onPick} />
      </div>
    </div>
  )
}

function Builder({ blocks, index }: { blocks: string[]; index: number }) {
  const { t, change } = useGenerator()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const found = findItems('component', { query, category })
  const edit = (next: (blocks: string[]) => string[]) => change((c) => ({ pages: c.pages.map((p, i) => (i === index ? { ...p, blocks: next(p.blocks) } : p)) }))
  return (
    <div id="g-builder">
      <BlockList blocks={blocks} onMove={(from, to) => edit((list) => moved(list, from, to))} onRemove={(id) => edit((list) => list.filter((x) => x !== id))} />
      <h3>{t('addBlocks')}</h3>
      <ComponentFind name="blocks" query={query} category={category} onQuery={setQuery} onCategory={setCategory} />
      <div id="g-list-blocks">
        <List kind="component" name="blocks" found={found} chosen={blocks} onPick={(id, on) => edit((list) => toggle(list, id, on))} />
      </div>
    </div>
  )
}

interface Drag {
  from: number
  to: number
  y: number
  // Where the drag began, and the middle of every row at that moment.
  start: number
  centers: number[]
}
interface BlockListProps {
  blocks: string[]
  onMove: (from: number, to: number) => void
  onRemove: (id: string) => void
}
// The page from top to bottom. Rows move with the handle, by mouse or finger, or with the buttons.
function BlockList({ blocks, onMove, onRemove }: BlockListProps) {
  const { t } = useGenerator()
  const list = useRef<HTMLOListElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  if (!blocks.length) return <p className="g-none g-empty">{t('noBlocks')}</p>

  function grab(e: PointerEvent<HTMLElement>, from: number) {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const centers = [...list.current!.children].map((row) => row.getBoundingClientRect()).map((box) => box.top + box.height / 2)
    setDrag({ from, to: from, y: 0, start: e.clientY, centers })
  }
  function follow(e: PointerEvent<HTMLElement>) {
    if (!drag) return
    const { from, start, centers } = drag
    const y = e.clientY - start
    // The number of other rows above the pointer is the new place.
    const to = centers.filter((c, i) => i !== from && c < centers[from] + y).length
    setDrag({ ...drag, to, y })
  }
  function drop() {
    if (drag && drag.to !== drag.from) onMove(drag.from, drag.to)
    setDrag(null)
  }
  function shift(i: number) {
    if (!drag) return undefined
    const { from, to, y, centers } = drag
    if (i === from) return `translateY(${y}px)`
    const step = centers.length > 1 ? centers[1] - centers[0] : 0
    if (i > from && i <= to) return `translateY(${-step}px)`
    if (i < from && i >= to) return `translateY(${step}px)`
  }
  // The same button of the row at its new place keeps the focus, because rows keep their elements.
  return (
    <ol className="g-blocks" ref={list} tabIndex={-1} aria-label={t('blocks')} data-dragging={drag ? '' : undefined}>
      {blocks.map((id, i) => {
        const { name = id, category = '' } = COMPONENTS[id] ?? {}
        return (
          <li key={id} data-block={id} data-held={drag?.from === i ? '' : undefined} style={{ transform: shift(i) }}>
            <span className="g-handle" title={t('dragBlock')} aria-hidden="true" onPointerDown={(e) => grab(e, i)} onPointerMove={follow} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
              <Icon name="menu" size={18} />
            </span>
            <span>
              <b>{name}</b>
              <small>{category}</small>
            </span>
            <button type="button" className="ib g-up" data-g="block-up" aria-label={`${t('blockUp')}: ${name}`} title={t('blockUp')} disabled={!i} onClick={() => onMove(i, i - 1)}>
              <Icon name="down" size={18} />
            </button>
            <button type="button" className="ib" data-g="block-down" aria-label={`${t('blockDown')}: ${name}`} title={t('blockDown')} disabled={i === blocks.length - 1} onClick={() => onMove(i, i + 1)}>
              <Icon name="down" size={18} />
            </button>
            <button
              type="button"
              className="ib"
              data-g="block-remove"
              aria-label={t('remove', { name })}
              title={t('remove', { name })}
              onClick={(e) => {
                keepFocus(e)
                onRemove(id)
              }}
            >
              <Icon name="close" size={18} />
            </button>
          </li>
        )
      })}
    </ol>
  )
}
