// The KhoaForge library: the same 80 templates, 150 components, 30 themes and 500 icons that the
// site shows. index.html is the only copy. The browser reads it from the page, Node from the file.
const page = globalThis.document
  ? null
  : (await import('node:fs')).readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const block = (id) => page ? page.split(`id="${id}">`)[1].split('</script>')[0] : document.getElementById(id).textContent
const json = (id) => JSON.parse(block(id + '-data'))

export const pascal = (id) => id.replace(/(^|-)([a-z0-9])/g, (_, dash, c) => c.toUpperCase())
const TOKEN = /var\(--(canvas|text|muted|card|soft|accent)\)/
const entry = (kind) => (v) => [v.id, {
  id: v.id, kind, name: v.name, category: v.category, tags: v.tags, component: pascal(v.id),
  html: v.html.trim(), css: v.css.trim(), js: v.javascript.trim(),
  // Many designs have a palette of their own, which a theme leaves alone.
  themed: TOKEN.test(v.css),
}]
export const TEMPLATES = Object.fromEntries(json('templates').map(entry('template')))
export const COMPONENTS = Object.fromEntries(json('components').map(entry('component')))
export const TEMPLATE_IDS = Object.keys(TEMPLATES)
export const COMPONENT_IDS = Object.keys(COMPONENTS)
export const ICONS = json('icons')
export const ICON_IDS = ICONS.map((i) => i.name)
export const iconOf = new Map(ICONS.map((i) => [i.name, i]))
export const SITE_THEMES = json('themes')
export const PREVIEW_BASE = block('preview-base').trim()
