// Library markup for each framework. The input is always our own HTML, never user text.
export const VOID = new Set(['area', 'br', 'hr', 'img', 'input', 'path', 'circle', 'ellipse', 'rect', 'polyline', 'line', 'stop', 'feGaussianBlur', 'feColorMatrix', 'feComposite'])

// Characters that look like a normal space, which linters reject in source files.
const SPACES = '\\u00a0\\u2000-\\u200b\\u202f\\u205f\\u3000'
const SPECIAL = new RegExp(`[{}@${SPACES}]`, 'g')
const ODD_SPACE = new RegExp(`[${SPACES}]`)
// Vue, Svelte, Angular, Astro and Razor all read HTML. Only their own marks need care.
export const templateHtml = (html: string, depth = 0) => indentHtml(html.replace(SPECIAL, (c: string) => `&#${c.charCodeAt(0)};`), depth)
// White space matters inside these two elements, so markup that has them stays where it is.
export const indentHtml = (html: string, depth: number) => (/<(pre|textarea)\b/.test(html) ? html : html.replace(/^(?=.)/gm, ' '.repeat(depth)))

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', middot: '·', times: '×', rarr: '→', larr: '←', hellip: '…', ndash: '–', mdash: '—' }
export const decode = (text: string) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all: string, dec, hex: string, name: string) => {
    if (name && !ENTITIES[name]) throw Error('Unknown entity ' + all)
    return name ? ENTITIES[name] : String.fromCodePoint(dec ? +dec : parseInt(hex, 16))
  })

type Attribute = [name: string, value: string | true]
interface Element {
  tag: string
  attrs: Attribute[]
  children: Child[]
}
type Child = Element | string

export function parse(html: string) {
  const root: Element = { tag: '', attrs: [], children: [] }
  const stack = [root]
  let end = 0
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
    if (m.index !== end) throw Error('Unexpected markup: ' + html.slice(end, end + 40))
    end = m.index + m[0].length
    const [, closing, tag, attrs, self, text] = m
    if (text !== undefined) stack.at(-1)!.children.push(decode(text))
    else if (closing) {
      if (stack.length > 1 && stack.at(-1)!.tag === tag) stack.pop()
      else if (!VOID.has(tag)) throw Error('Unexpected </' + tag + '>')
    } else {
      const node: Element = { tag, attrs: [...attrs.matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)].map(([, name, value]): Attribute => [name, value === undefined ? true : decode(value)]), children: [] }
      stack.at(-1)!.children.push(node)
      const empty = VOID.has(tag) && !html.startsWith('</' + tag, end)
      if (!self && !empty) stack.push(node)
    }
  }
  if (end !== html.length || stack.length > 1) throw Error('Unclosed <' + stack.at(-1)!.tag + '>')
  return root.children
}

// ----- JSX -----
const NAMES: Record<string, string> = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', maxlength: 'maxLength', minlength: 'minLength', readonly: 'readOnly', spellcheck: 'spellCheck',
  autocomplete: 'autoComplete', autocapitalize: 'autoCapitalize', novalidate: 'noValidate', inputmode: 'inputMode', contenteditable: 'contentEditable',
  colspan: 'colSpan', rowspan: 'rowSpan', datetime: 'dateTime', autofocus: 'autoFocus',
}
const NUMBERS = /^(tabindex|maxlength|minlength|rows|cols|colspan|rowspan|aria-value(now|min|max))$/
const quote = (text: string) => (/["\\\n]/.test(text) || ODD_SPACE.test(text) ? `{${JSON.stringify(text)}}` : `"${text.replaceAll('&', '&amp;')}"`)
function styleObject(value: string) {
  const pairs = value.split(/;(?![^(]*\))/).map((s: string) => s.trim()).filter(Boolean).map((s: string) => {
    const at = s.indexOf(':')
    const name = s.slice(0, at).trim()
    return [name.startsWith('--') ? `'${name}'` : name.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase()), JSON.stringify(s.slice(at + 1).trim()), name.startsWith('--')]
  })
  return { text: `{ ${pairs.map(([k, v]) => `${k}: ${v}`).join(', ')} }`, custom: pairs.some((p) => p[2]) }
}
function jsxAttributes({ tag, attrs }: Element, ts: boolean) {
  const type = String(attrs.find(([n]) => n === 'type')?.[1])
  const field = (tag === 'input' && !/^(checkbox|radio|submit|button)$/.test(type)) || tag === 'textarea'
  return attrs.map(([name, value]) => {
    if (name === 'style') {
      const { text, custom } = styleObject(String(value))
      return `style={${text}${custom && ts ? ' as CSSProperties' : ''}}`
    }
    if (name === 'checked') return 'defaultChecked'
    if (name === 'value' && field) return 'defaultValue=' + quote(String(value))
    if (name === 'contenteditable') return 'contentEditable suppressContentEditableWarning'
    const key = NAMES[name] || (/^(data|aria)-/.test(name) ? name : name.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase()))
    if (value === true) return /^data-/.test(name) ? key + '=""' : key
    return NUMBERS.test(name) ? `${key}={${Number(value)}}` : `${key}=${quote(value)}`
  })
}
const INLINE = new Set('a b i em strong small span code kbd mark sup s u q label button input select output canvas svg textarea br time progress'.split(' '))
const inline = (node: Child | undefined) => node !== undefined && (typeof node === 'string' || INLINE.has(node.tag))
const jsxText = (text: string) => (/[{}<>"']/.test(text) || ODD_SPACE.test(text) ? null : text.replaceAll('&', '&amp;'))

// Lines of JSX. JSX drops white space that holds a line break, so where it separates inline
// content it is written as {' '}.
function jsxLines(nodes: Child[], ts: boolean): string[] {
  const lines: string[] = []
  nodes.forEach((node, i) => {
    if (typeof node === 'string') {
      const text = node.replace(/[ \t\r\n]+/g, ' ')
      const before = inline(nodes[i - 1])
      const after = inline(nodes[i + 1])
      if (!text.trim()) {
        if (before && after) lines.push("{' '}")
        return
      }
      const core = text.replace(/^ | $/g, '')
      if (text.startsWith(' ') && before) lines.push("{' '}")
      lines.push(jsxText(core) ?? `{${JSON.stringify(core)}}`)
      if (text.endsWith(' ') && after) lines.push("{' '}")
      return
    }
    const { tag, children } = node
    let attributes = jsxAttributes(node, ts)
    let inner: string[] = []
    if (tag === 'textarea') {
      const value = children.join('').replace(/^\n/, '')
      if (value) attributes = [...attributes, `defaultValue={${JSON.stringify(value)}}`]
    } else if (tag === 'pre') {
      // White space matters here, so text stays one string.
      inner = children.map((c) => (typeof c === 'string' ? `{${JSON.stringify(c)}}` : jsxLines([c], ts).join('')))
    } else inner = jsxLines(children, ts)
    const open = [tag, ...attributes].join(' ')
    const one = inner.length ? `<${open}>${inner.join('')}</${tag}>` : `<${open} />`
    if (one.length <= 96 && inner.length < 2) return lines.push(one)
    const start = open.length <= 96 ? [`<${open}`] : [`<${tag}`, ...attributes.map((a) => '  ' + a)]
    if (!inner.length) return start.length === 1 ? lines.push(start[0] + ' />') : lines.push(...start, '/>')
    if (start.length === 1) start[0] += '>'
    else start.push('>')
    lines.push(...start, ...inner.map((l) => '  ' + l), `</${tag}>`)
  })
  return lines
}
export function jsx(html: string, { ts, depth }: { ts: boolean; depth: number }) {
  const code = jsxLines(parse(html), ts).join('\n' + ' '.repeat(depth))
  return { code, usesStyleType: code.includes(' as CSSProperties') }
}
export const entities = (text: string) =>
  String(text).replace(/[&<>"'{}@]/g, (c) => `&#${c.charCodeAt(0)};`)
