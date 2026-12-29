'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { UI_ICONS } from '../data/ui-icons'
import { bundle } from '../lib/document'
import { copy, toast } from '../lib/feedback'
import { useLibrary } from '../lib/library'
import { iconSvg } from '../lib/svg'
import type { Item } from '../lib/types'
import { useUserData } from '../lib/user-data'
import { Button } from './button'
import { ColorField } from './color-field'
import { Icon } from './icon'
import { Preview } from './preview'
import { Select } from './select'
import { InspectorSkeleton } from './skeleton'

// A color, or the smallest, usual and largest number of pixels.
const SPECS = {
  color: '#ffffff',
  background: '#7152db',
  'border-radius': [0, 18, 150],
  padding: [0, 14, 96],
  gap: [0, 12, 80],
  'font-size': [10, 17, 64],
  width: [90, 238, 1200],
  height: [40, 70, 900],
} as const
type Property = keyof typeof SPECS
type Values = Partial<Record<Property, string>>
const PROPERTIES = Object.keys(SPECS) as Property[]
const isColor = (property: Property) => typeof SPECS[property] === 'string'
const usual = (property: Property) => {
  const spec = SPECS[property]
  return typeof spec === 'string' ? spec : String(spec[1])
}
const withUnit = (property: Property, value: string) => value + (isColor(property) ? '' : 'px')

interface InspectorProps {
  components: { id: string; name: string }[]
}
export function Inspector(props: InspectorProps) {
  return (
    <Suspense fallback={<Workbench {...props} />}>
      <LinkedWorkbench {...props} />
    </Suspense>
  )
}
function LinkedWorkbench(props: InspectorProps) {
  const id = useSearchParams().get('id') ?? undefined
  return <Workbench {...props} id={id} key={id} />
}

function Workbench({ components, id }: InspectorProps & { id?: string }) {
  const router = useRouter()
  const own = useUserData().items.filter((v) => v.published && !v.template)
  const library = useLibrary()
  const names = [...own, ...components]
  const item = id ? (own.find((v) => v.id === id) ?? library?.get(id)) : undefined
  const known = names.some((v) => v.id === id)
  return (
    <>
      <div className="field max-w-md mb-5">
        Component
        <Select
          id="inspect-item"
          label="Component"
          value={known ? id! : ''}
          options={[['', 'Generate Button'], ...names.map((v) => [v.id, v.name] as const)]}
          onChange={(value) => router.push('/inspector/' + (value ? '?id=' + value : ''))}
        />
      </div>
      {known && !item ? <InspectorSkeleton /> : item && !item.template ? <DesignPanel item={item} /> : <ButtonPanel />}
    </>
  )
}

interface PanelProps {
  values: Values
  // What a field shows instead of its value.
  labels?: Values
  css: string
  html: string
  onChange: (values: Values) => void
  onReset: () => void
  children: React.ReactNode
}
function Panel({ values, labels, css, html, onChange, onReset, children }: PanelProps) {
  const set = (property: Property) => (value: string) => onChange({ [property]: value })
  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-6">
      <form className="box grid gap-3" onSubmit={(e) => e.preventDefault()}>
        {PROPERTIES.map((property) => {
          const spec = SPECS[property]
          const value = values[property] ?? usual(property)
          return (
            <label className="field metric" key={property}>
              {property}
              <output>{labels?.[property] ?? withUnit(property, value)}</output>
              {typeof spec === 'string' ? (
                <ColorField name={property} label={property} value={value} onChange={set(property)} />
              ) : (
                <input name={property} aria-label={property} type="range" min={spec[0]} max={spec[2]} value={value} onChange={(e) => set(property)(e.target.value)} />
              )}
            </label>
          )
        })}
        <Button icon="reset" onClick={onReset}>
          Reset
        </Button>
      </form>
      <div className="min-w-0">
        <div className="box grid place-items-center min-h-80 overflow-auto" id="test">
          {children}
        </div>
        <div className="flex flex-wrap gap-3 my-5">
          <Button icon="copy" onClick={() => copy(css)}>
            Copy CSS
          </Button>
          <Button icon="code" onClick={() => copy(html)}>
            Copy HTML
          </Button>
        </div>
        <pre tabIndex={0}>{css}</pre>
      </div>
    </div>
  )
}

// Without a component, the tool designs one button from scratch.
const BUTTON: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'system-ui',
  maxWidth: '100%',
  boxSizing: 'border-box',
  border: 'none',
}
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
const camel = (name: string) => name.replace(/-(.)/g, (_, letter: string) => letter.toUpperCase())
function ButtonPanel() {
  const [values, setValues] = useState<Values>({})
  const chosen = PROPERTIES.map((property) => [property, withUnit(property, values[property] ?? usual(property))])
  const style: CSSProperties = { ...BUTTON, ...Object.fromEntries(chosen.map(([property, value]) => [camel(property), value])) }
  const rules = Object.entries(style).map(([name, value]) => `${kebab(name)}: ${value}`)
  const icon = iconSvg(UI_ICONS.spark, { size: 19, color: 'currentColor', stroke: 1.7 })
  return (
    <Panel
      values={values}
      css={`.forge {\n  ${rules.join(';\n  ')};\n}`}
      html={`<button type="button" class="forge" style="${rules.join('; ')}">${icon} Generate</button>`}
      onChange={(part) => setValues({ ...values, ...part })}
      onReset={() => setValues({})}
    >
      <button type="button" className="forge" style={style} onClick={() => toast('Đã thử nút mẫu')}>
        <Icon name="spark" /> Generate
      </button>
    </Panel>
  )
}

// Runs inside the preview. Reports the styles of the root element and applies the edited ones.
const BRIDGE = `{
 const root=document.body.firstElementChild
 if(root){
 void root.offsetHeight
 const style=getComputedStyle(root)
 const keys=${JSON.stringify(PROPERTIES)}
 const initialStyles=Object.fromEntries(keys.map(k=>[k,style.getPropertyValue(k==='background'?'background-color':k)]))
 const node=document.createElement('style')
 document.head.append(node)
 addEventListener('message',event=>{if(event.source===parent&&typeof event.data?.overrides==='string')node.textContent=event.data.overrides})
 initialStyles.width=root.offsetWidth+'px'
 initialStyles.height=root.offsetHeight+'px'
 parent.postMessage({initialStyles},'*')
 }
 }`
// Only numbers and colors may cross the sandbox boundary into the page.
function fromPreview(raw: string, property: Property) {
  if (!isColor(property)) return Number.isFinite(parseFloat(raw)) ? String(Math.round(parseFloat(raw))) : undefined
  const rgb = raw.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
  return rgb ? '#' + rgb.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('') : undefined
}
function DesignPanel({ item }: { item: Item }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [original, setOriginal] = useState<Values>({})
  const [changed, setChanged] = useState<Values>({})
  const rules = PROPERTIES.filter((property) => changed[property] !== undefined).map((property) => `${property}: ${withUnit(property, changed[property]!)} !important;`)
  const css = `body > :first-child {\n  ${rules.join('\n  ')}\n}`
  useEffect(() => {
    const read = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !e.data?.initialStyles) return
      const entries = PROPERTIES.map((property) => [property, e.data.initialStyles[property]] as const)
      setOriginal(Object.fromEntries(entries.filter(([, raw]) => typeof raw === 'string' && raw.length <= 80)))
    }
    addEventListener('message', read)
    return () => removeEventListener('message', read)
  }, [])
  useEffect(() => frame.current?.contentWindow?.postMessage({ overrides: css }, '*'), [css, original])
  const values = Object.fromEntries(PROPERTIES.map((property) => [property, changed[property] ?? fromPreview(original[property] ?? '', property)])) as Values
  const labels = Object.fromEntries(PROPERTIES.filter((p) => changed[p] === undefined).map((p) => [p, original[p] || 'Mặc định'])) as Values
  const { id, name, html, css: styles, javascript } = item
  return (
    <Panel
      values={values}
      labels={labels}
      css={css}
      html={bundle({ ...item, css: item.css + '\n' + css })['Full Code']}
      onChange={(part) => setChanged({ ...changed, ...part })}
      onReset={() => setChanged({})}
    >
      <Preview item={{ id, name, html, css: styles, javascript: BRIDGE + '\n' + javascript }} ref={frame} />
    </Panel>
  )
}
