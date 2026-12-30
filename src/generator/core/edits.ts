// What people change inside a library item: its texts, pictures, and where buttons and links lead.
// Everything is written into the item before a generator sees it, so all frameworks get it at once.
import type { Config, ItemEdits, LibraryItem, SiteLanguage } from '../types.ts'
import { VOID, decode } from './markup.ts'
import { jsString, xml } from './text.ts'
import { crc32 } from './zip.ts'

export interface Slot {
  tag: string
  parent: number
  attrs: Record<string, string>
  // Where the start tag begins, and where its attributes end.
  start: number
  end: number
  // Whether there is any text inside.
  text: boolean
}
interface TextSlot {
  // The element that holds the text.
  parent: number
  value: string
  start: number
  end: number
}
interface Piece {
  value: string
  start: number
  end: number
  // The literal around the piece, and how it is quoted.
  from: number
  to: number
  quote: string
}
export interface Slots {
  elements: Slot[]
  // Texts of the markup, in the order of the document. White space alone does not count.
  texts: TextSlot[]
  // Texts that the script writes, without repeats.
  phrases: string[]
  pieces: Piece[]
  sum: string
}

const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>|([^<]+)/g
function readMarkup(html: string) {
  const elements: Slot[] = []
  const texts: TextSlot[] = []
  const stack = [-1]
  for (const m of html.matchAll(TAG)) {
    const [all, closing, tag, attributes, self, text] = m
    const parent = stack.at(-1)!
    if (text !== undefined) {
      const value = decode(text)
      if (!value.trim()) continue
      const lead = text.length - text.trimStart().length
      texts.push({ parent, value: value.trim().replace(/\s+/g, ' '), start: m.index + lead, end: m.index + text.trimEnd().length })
      for (let i = parent; i >= 0; i = elements[i].parent) elements[i].text = true
    } else if (closing) {
      if (stack.length > 1 && elements[parent].tag === tag) stack.pop()
    } else {
      const attrs = Object.fromEntries([...attributes.matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)].map(([, name, value = '']) => [name, decode(value)]))
      const start = m.index
      elements.push({ tag, parent, attrs, start, end: start + 1 + tag.length + attributes.length, text: false })
      if (!self && !(VOID.has(tag) && !html.startsWith('</' + tag, start + all.length))) stack.push(elements.length - 1)
    }
  }
  return { elements, texts }
}

// ----- Texts of a script -----
interface Literal {
  quote: string
  from: number
  to: number
  // The parts of a template literal that are plain text.
  chunks: [start: number, end: number][]
  key: boolean
}
// Finds the strings of a script. Comments and regular expressions are stepped over.
function readLiterals(code: string) {
  const found: Literal[] = []
  function scan(i: number, inTemplate: boolean): number {
    let last = ''
    let depth = 0
    while (i < code.length) {
      const c = code[i]
      if (code.startsWith('//', i)) i = code.indexOf('\n', i) < 0 ? code.length : code.indexOf('\n', i)
      else if (code.startsWith('/*', i)) i = code.indexOf('*/', i) + 2
      else if (c === "'" || c === '"') {
        const from = i++
        while (code[i] !== c) i += code[i] === '\\' ? 2 : 1
        i++
        // { 'like this': 1 } is a name, not a text.
        const key = /^\s*:/.test(code.slice(i, i + 40)) && /[{,]$/.test(last)
        found.push({ quote: c, from, to: i, chunks: [[from + 1, i - 1]], key })
        last = 'a'
      } else if (c === '`') {
        const from = i++
        const chunks: Literal['chunks'] = []
        let start = i
        while (code[i] !== '`') {
          if (code[i] === '\\') i += 2
          else if (code.startsWith('${', i)) {
            chunks.push([start, i])
            i = scan(i + 2, true)
            start = i
          } else i++
        }
        chunks.push([start, i++])
        found.push({ quote: '`', from, to: i, chunks, key: false })
        last = 'a'
      } else if (c === '/' && (!last || /[(,=:[!&|?{};+\-*%<>~]$/.test(last) || /\b(return|typeof|case)$/.test(last))) {
        let set = false
        for (i++; code[i] !== '/' || set; i++) {
          if (code[i] === '\\') i++
          else if (code[i] === '[') set = true
          else if (code[i] === ']') set = false
        }
        i++
        last = 'a'
      } else {
        if (inTemplate && c === '{') depth++
        if (inTemplate && c === '}' && !depth--) return i + 1
        if (!/\s/.test(c)) last = (/\w/.test(c) && /\w$/.test(last) && /\w/.test(code[i - 1]) ? last : '') + c
        i++
      }
    }
    return i
  }
  scan(0, false)
  return found.sort((a, b) => a.from - b.from)
}
const ESCAPES: Record<string, string> = { n: '\n', t: '\t' }
const unescape = (raw: string) => raw.replace(/\\(?:u([\da-fA-F]{4})|x([\da-fA-F]{2})|([\s\S]))/g, (_, u, x, c) => (c ? (ESCAPES[c] ?? c) : String.fromCharCode(parseInt(u ?? x, 16))))
// Names of keys, events, classes, colours and drawings also are strings, but nobody reads them.
const CODE = /^[a-z][\w-]*$|^[#.[:*]|^--|[{}<>=]|^[Mm][\d\s.,-]|^(\w|-)+\(|^[a-z]{2}-[A-Z]{2}$|^(Escape|Enter|Tab|Backspace|Delete|Home|End|Page(Up|Down)|Arrow\w+|Key[A-Z]|Shift|Control|Meta|Alt|Digit\d)$|^https?:|^[\w-]+ (?:[\w-]+ )*[.#[]|^(\d|\.)+(px|ms|s|%|deg|em|rem)\b/
const READABLE = /\p{L}|^[$€£₫¥]\s?\d/u
const isText = (value: string) => READABLE.test(value) && !CODE.test(value) && !(/^[a-z\d :.,()%/#-]+$/.test(value) && /\b(px|ease|linear|solid|var|url|rgb|scale|translate|rotate)\b|^[\w-]+: /.test(value))
function readScript(code: string) {
  const pieces: Piece[] = []
  for (const { quote, from, to, chunks, key } of readLiterals(code)) {
    if (key) continue
    // Markup inside a string counts as well, but only what is between its tags. A value that is
    // put into a template takes one character here, so that a tag may hold it.
    const joined = chunks.map(([a, b]) => code.slice(a, b)).join('\u0001')
    const at = (offset: number) => {
      for (const [a, b] of chunks) {
        if (offset <= b - a) return a + offset
        offset -= b - a + 1
      }
      return to
    }
    for (const m of joined.replace(/<\/?[a-zA-Z][^>]*(>|$)|^[^<>]*[\w"']\s*\/?>(?=.*<\/)/g, (tag) => '\u0001'.repeat(tag.length)).matchAll(/[^\u0001]+/g)) {
      const raw = m[0].trim()
      if (!raw || raw.includes('\n')) continue
      const value = unescape(raw)
      if (!isText(value)) continue
      const start = at(m.index + m[0].indexOf(raw))
      pieces.push({ value, start, end: start + raw.length, from, to, quote })
    }
  }
  return pieces
}

const cache = new Map<string, Slots>()
// `item` has to be the design from the catalog, because the numbers count its elements and texts.
export function slotsOf(item: LibraryItem): Slots {
  const known = cache.get(item.id)
  if (known) return known
  const pieces = readScript(item.js)
  const slots = { ...readMarkup(item.html), pieces, phrases: [...new Set(pieces.map((p) => p.value))], sum: crc32(new TextEncoder().encode(item.html + item.js)).toString(36) }
  cache.set(item.id, slots)
  return slots
}

// ----- Keys -----
// 3 is a text of the markup, p7 the placeholder of an element, s2 a text of the script.
export function originalText({ texts, elements, phrases }: Slots, key: string): string | undefined {
  const n = Number(key.replace(/^[ps]/, ''))
  if (key[0] === 's') return phrases[n]
  if (key[0] === 'p') return elements[n]?.attrs.placeholder
  return texts[n]?.value
}
export const textKeys = ({ texts, elements }: Slots) => [
  ...texts.map((text, i) => ({ key: String(i), at: text.parent })),
  ...elements.flatMap((element, i) => ('placeholder' in element.attrs ? [{ key: 'p' + i, at: i }] : [])),
].sort((a, b) => a.at - b.at).map(({ key }) => key)
// The element that a link belongs to: the button around a text, or else what holds the text.
export function linkOf({ elements }: Slots, from: number) {
  for (let i = from; i >= 0; i = elements[i].parent) {
    if (/^(label|select|option|summary|input|textarea|canvas|table|tbody|thead|tr|ul|ol)$/.test(elements[i].tag)) return -1
    if (/^(a|button)$/.test(elements[i].tag)) return i
  }
  let i = from
  while (i >= 0 && isDrawing(elements, i)) i = elements[i].parent
  return i
}
const isDrawing = (elements: Slot[], i: number) => {
  for (; i >= 0; i = elements[i].parent) if (elements[i].tag === 'svg') return true
  return false
}
// The drawing or empty area around an element, which a picture can take the place of.
export function pictureOf({ elements }: Slots, from: number) {
  let best = -1
  for (let i = from; i >= 0; i = elements[i].parent) {
    const { tag, attrs, text } = elements[i]
    if (tag === 'svg') return i
    if (/^(input|select|textarea|canvas|button|a|br|hr|table|tr|td|progress|meter|option)$/.test(tag)) return best
    if (attrs.role === 'img') return i
    if (text || holdsControl(elements, i)) return best
    best = i
  }
  return best
}
function holdsControl(elements: Slot[], root: number) {
  return elements.some((element, i) => {
    if (i <= root || !/^(input|select|textarea|canvas|button|a)$/.test(element.tag)) return false
    let at = element.parent
    while (at > root) at = elements[at].parent
    return at === root
  })
}

// ----- Writing -----
// Scripts put their texts into markup, where these characters would mean something.
const harmless = (text: string) => text.replaceAll('<', '‹').replaceAll('>', '›')
export const scriptText = (text: string) => harmless(text).replace(/"([^"]*)"/g, '“$1”').replaceAll('"', '”').replaceAll("'", '’').replaceAll('`', '’')
// Nothing at all would change how many texts there are.
const shown = (text: string) => text.trim() || '\u200b'
export const markupValue = (text: string) => shown(harmless(text))

export interface EditContext {
  // The first one is what the markup holds, and visitors can switch to the other.
  languages: SiteLanguage[]
  // The address of a page by its place in the list, or nothing when there is no such page.
  pageAddress: (index: number) => string | undefined
  // Previews hold their pictures in the document.
  picture: (id: string) => string
  linkTarget?: string
}
function setAttributes(tag: string, changes: Record<string, string | null>) {
  for (const [name, value] of Object.entries(changes)) {
    tag = tag.replace(new RegExp(`\\s+${name}(\\s*=\\s*"[^"]*")?(?=\\s|$)`), '')
    if (value !== null) tag += ` ${name}="${xml(value)}"`
  }
  return tag
}
export const isPage = (link: string) => link.startsWith('page:')

export function applyEdits(item: LibraryItem, edits: ItemEdits | undefined, { languages, pageAddress, picture, linkTarget }: EditContext): LibraryItem {
  const { texts = {}, links = {}, pictures = {} } = edits ?? {}
  if (!edits || ![texts, links, pictures].some((group) => Object.keys(group).length)) return item
  const slots = slotsOf(item)
  const [main, other] = languages
  // A text that the script repeats changes along with the markup.
  const twins = new Map(slots.phrases.map((value, i) => ['s' + i, slots.texts.findIndex((text) => text.value === value)]))
  const textIn = (language: SiteLanguage | undefined, key: string) => {
    if (!language) return undefined
    const own = texts[language]
    const twin = twins.get(key)
    return own?.[key] ?? (twin !== undefined && twin >= 0 ? own?.[twin] : undefined)
  }
  const words: Record<string, string> = {}
  // The text for the markup, or nothing if it stays. The other language is kept aside.
  const write = (key: string, clean: (text: string) => string) => {
    const [first, second] = [textIn(main, key), textIn(other, key)]
    if (first === undefined && second === undefined) return undefined
    const original = originalText(slots, key)!
    const text = first === undefined ? original : shown(clean(first))
    if (other) {
      const there = second === undefined ? original : shown(clean(second))
      if (there !== text) words[key] = there
    }
    return text
  }

  // Markup, from the end to the start, so that the places of earlier changes stay right.
  const changes: { start: number; end: number; text: string }[] = []
  slots.texts.forEach(({ start, end }, i) => {
    const text = write(String(i), harmless)
    if (text !== undefined) changes.push({ start, end, text: xml(text) })
  })
  slots.elements.forEach(({ start, end, tag, attrs }, i) => {
    const attributes: Record<string, string | null> = {}
    const placeholder = 'placeholder' in attrs ? write('p' + i, harmless) : undefined
    if (placeholder !== undefined) attributes.placeholder = placeholder
    if (pictures[i]) {
      const { alt } = pictures[i]
      Object.assign(attributes, { 'data-picture': String(i), role: alt ? 'img' : null, 'aria-label': alt || null, 'aria-hidden': alt ? null : 'true' })
    }
    const target = addressOf(links[i])
    if (target !== undefined) {
      const outside = !isPage(links[i])
      if (tag === 'a') Object.assign(attributes, { href: target, ...(outside ? linkTarget && { target: linkTarget } : { 'data-to': target }) })
      else Object.assign(attributes, { role: 'link', ...(tag !== 'button' && { tabindex: '0' }), 'data-to': target })
    }
    if (Object.keys(attributes).length) changes.push({ start, end, text: setAttributes(item.html.slice(start, end), attributes) })
  })
  function addressOf(link: string | undefined) {
    return link === undefined ? undefined : isPage(link) ? pageAddress(Number(link.slice(5))) : link
  }
  let html = item.html
  for (const { start, end, text } of changes.sort((a, b) => b.start - a.start)) html = html.slice(0, start) + text + html.slice(end)

  const named = Object.entries(pictures)
  const css = named.length
    ? `${item.css}\n${named.map(([i, { id }]) => `[data-picture="${i}"] {\n  background: ${picture(id)} center / cover no-repeat !important;\n}`).join('\n')}\n[data-picture]::before,\n[data-picture]::after {\n  content: none !important;\n}\n[data-picture] > * {\n  visibility: hidden !important;\n}`
    : item.css

  // Script. In a project with two languages it asks for its texts when it starts.
  const said = new Map(slots.phrases.map((_, i) => ['s' + i, write('s' + i, scriptText)] as const))
  const call = (key: string, text: string) => `siteText('${key}', ${jsString(text)})`
  const parts = new Map<number, { end: number; text: string }>()
  for (const [from, group] of Map.groupBy(slots.pieces, (piece) => (piece.quote === '`' ? piece.start : piece.from))) {
    const { quote, to } = group[0]
    const inTemplate = quote === '`'
    let text = ''
    let at = from
    let calls = false
    for (const { value, start, end } of group) {
      const key = 's' + slots.phrases.indexOf(value)
      const next = said.get(key)
      if (next === undefined) continue
      calls ||= key in words
      text += item.js.slice(at, start) + (!(key in words) ? escapeFor(quote, next) : inTemplate ? '${' + call(key, next) + '}' : `${quote} + ${call(key, next)} + ${quote}`)
      at = end
    }
    if (at === from) continue
    if (inTemplate) parts.set(from, { end: at, text })
    else {
      text += item.js.slice(at, to)
      const empty = quote + quote
      if (calls && text.startsWith(empty + ' + ')) text = text.slice(5)
      if (calls && text.endsWith(' + ' + empty)) text = text.slice(0, -5)
      parts.set(from, { end: to, text: calls && !/^siteText\('s\d+', ('[^']*'|"[^"]*")\)$/.test(text) ? `(${text})` : text })
    }
  }
  let js = item.js
  for (const [from, { end, text }] of [...parts].sort(([x], [y]) => y - x)) js = js.slice(0, from) + text + js.slice(end)
  const byText = slots.phrases.flatMap((value, i) => {
    const target = addressOf(links['s' + i])
    return target === undefined ? [] : [...new Set([textIn(main, 's' + i), textIn(other, 's' + i), value])].flatMap((text) => (text === undefined ? [] : [[text === value ? value : scriptText(text), target] as const]))
  })
  const speaks = Object.keys(words).length > 0
  return {
    ...item,
    html,
    css,
    // Without a script of its own, the item still needs the code that translates it.
    js: js || (speaks ? '// Only the texts change.' : ''),
    ...(speaks && { words: { [other]: words } }),
    ...(byText.length && { madeLinks: Object.fromEntries(byText) }),
    pictures: [...new Set(named.map(([, { id }]) => id))],
    linked: byText.length > 0 || /\sdata-to="/.test(html),
  }
}
const escapeFor = (quote: string, text: string) => text.replace(/[\\\n]/g, (c) => (c === '\n' ? '\\n' : '\\\\')).replaceAll(quote, '\\' + quote).replaceAll('${', '\\${')

// ----- Changing -----
type Edits = Record<string, ItemEdits>
const withKey = <T>(group: Record<string, T> | undefined, key: string, value: T | null) => {
  const next = { ...group }
  if (value === null) delete next[key]
  else next[key] = value
  return Object.keys(next).length ? next : undefined
}
// Drops what is empty, so an item without changes has no entry.
function put(edits: Edits, item: LibraryItem, patch: ItemEdits): Edits {
  const own = Object.entries({ ...edits[item.id], ...patch })
  const kept = Object.fromEntries(own.filter(([key, group]) => key !== 'sum' && group && Object.keys(group).length))
  const others = Object.fromEntries(Object.entries(edits).filter(([id]) => id !== item.id))
  return Object.keys(kept).length ? { ...others, [item.id]: { sum: slotsOf(item).sum, ...kept } } : others
}
export function setText(edits: Edits, item: LibraryItem, language: SiteLanguage, key: string, text: string | null): Edits {
  const texts = { ...edits[item.id]?.texts }
  const own = withKey(texts[language], key, text === originalText(slotsOf(item), key) ? null : text)
  if (own) texts[language] = own
  else delete texts[language]
  return put(edits, item, { texts })
}
export const setLink = (edits: Edits, item: LibraryItem, key: string, link: string | null) => put(edits, item, { links: withKey(edits[item.id]?.links, key, link) })
export const setPicture = (edits: Edits, item: LibraryItem, key: string, picture: { id: string; alt: string } | null) => put(edits, item, { pictures: withKey(edits[item.id]?.pictures, key, picture) })
// The text that an item shows now.
export function currentText({ texts = {} }: ItemEdits, slots: Slots, language: SiteLanguage, key: string) {
  const own = texts[language] ?? {}
  return own[key] ?? (key[0] === 's' ? own[slots.texts.findIndex((text) => text.value === slots.phrases[Number(key.slice(1))])] : undefined) ?? originalText(slots, key) ?? ''
}
// Whether the script writes the same text, so that a change needs the script to start again.
export const inScript = (slots: Slots, key: string) => key[0] === 's' || (/^\d/.test(key) && slots.phrases.includes(originalText(slots, key) ?? ''))
// Links follow their pages. `place` gives the new place of a page, or nothing for a deleted one.
export function movePages(edits: Edits, place: (index: number) => number | null): Edits {
  return Object.fromEntries(Object.entries(edits).flatMap(([id, item]) => {
    if (!item.links) return [[id, item]]
    const { links, ...rest } = item
    const kept = Object.entries(links).flatMap(([key, link]) => {
      if (!isPage(link)) return [[key, link]]
      const to = place(Number(link.slice(5)))
      return to === null ? [] : [[key, 'page:' + to]]
    })
    if (kept.length) return [[id, { ...rest, links: Object.fromEntries(kept) }]]
    return Object.keys(rest).some((key) => key !== 'sum') ? [[id, rest]] : []
  }))
}
export const usesPicture = ({ favicon, shareImage, edits }: Pick<Config, 'favicon' | 'shareImage' | 'edits'>, id: string) =>
  id === favicon || id === shareImage || Object.values(edits).some(({ pictures = {} }) => Object.values(pictures).some((picture) => picture.id === id))
// What a click in the preview found. Nothing in here can be trusted, because the page wrote it.
export interface PreviewPick {
  item: string
  // The place of a text or a placeholder in the markup. Texts that a script has made have none.
  key: string | null
  text: string
  element: number
  made: boolean
}
// What can be changed about it.
export function describePick(pick: PreviewPick, item: LibraryItem, edits: ItemEdits, language: SiteLanguage) {
  const slots = slotsOf(item)
  let keys: string[] = []
  if (pick.key !== null && originalText(slots, pick.key) !== undefined && (pick.key[0] === 'p' || !pick.text || currentText(edits, slots, language, pick.key) === pick.text)) keys = [pick.key]
  else if (pick.text) {
    // A script can put a text together from several, so the longest matches count first.
    let rest = pick.text
    const found: [at: number, key: string][] = []
    for (const [i, value] of [...slots.phrases.keys()].map((i): [number, string] => [i, currentText(edits, slots, language, 's' + i)]).sort((a, b) => b[1].length - a[1].length)) {
      const at = value ? rest.indexOf(value) : -1
      if (at < 0 || /\p{L}/u.test(rest[at - 1] ?? '') || /\p{L}/u.test(rest[at + value.length] ?? '')) continue
      rest = rest.slice(0, at) + '\0'.repeat(value.length) + rest.slice(at + value.length)
      found.push([at, 's' + i])
    }
    keys = found.sort((a, b) => a[0] - b[0]).map(([, key]) => key)
    if (!keys.length && pick.key !== null && originalText(slots, pick.key) !== undefined) keys = [pick.key]
  }
  const element = pick.element < slots.elements.length ? pick.element : -1
  const link = pick.made ? (keys.length === 1 && keys[0][0] === 's' ? keys[0] : null) : element < 0 || pick.key?.[0] === 'p' ? null : linkOf(slots, element)
  const picture = pick.text || pick.made || element < 0 ? -1 : pictureOf(slots, element)
  return { keys, link: link === null || link === -1 ? null : String(link), picture: picture < 0 ? null : String(picture) }
}
