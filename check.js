// Development check only. The deployed site does not load this file.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const read = (path) => readFileSync(path, 'utf8')
const html = read('index.html')
for (const file of ['LICENSE', 'OFL.txt', 'PRIVACY.md', 'TERMS.md', 'THIRD_PARTY.md'])
  assert(existsSync(file), 'Missing policy or license: ' + file)
assert(html.includes('sandbox="allow-scripts allow-forms"'))
assert(!html.includes('allow-same-origin'))
assert(html.includes("form-action 'none'"))
function block(id) {
  const text = html.split('id="' + id + '">')[1]?.split('</script>')[0]
  assert(text, 'Missing block ' + id)
  return text
}
execFileSync(process.execPath, ['--input-type=module', '--check'], { input: block('app') })
const json = (name) => JSON.parse(block(name + '-data'))
const items = json('components')
const templates = json('templates')
const themes = json('themes')
const icons = json('icons')
const badges = JSON.parse(read('badges.js').split('const badgeCatalog = ')[1])
assert(badges.length >= 500)
assert.equal(new Set(badges.map(([name]) => name.trim().toLowerCase())).size, badges.length)
for (const [name, label, logo, color = 'white'] of badges) {
  assert(name && /^[^?#\s]+-[\da-f]{6}$/i.test(label), name)
  assert(!logo || !/[&\s]/.test(logo), name)
  assert(['black', 'white'].includes(color))
}
const categories = Object.values(json('categories')).flat()
const records = [...items, ...templates]
const unique = (list) => assert.equal(list.length, new Set(list).size, 'Duplicate record')
const featuredBadges = json('featured-badges')
assert.equal(featuredBadges.length, 8, 'Expected two rows of four homepage badges')
unique(featuredBadges.map(([name]) => name))
for (const row of featuredBadges) {
  const entry = badges.find(([name]) => name === row[0])
  assert.deepEqual(row, entry, `Homepage badge differs from catalog: ${row[0]}`)
}
unique(records.map((v) => v.id))
unique(records.map((v) => v.html))
unique(icons.map((v) => v.name))
unique(icons.map((v) => v.path))
unique(themes.map((v) => v.id))
assert(items.length >= 150 && templates.length >= 80 && icons.length >= 500 && themes.length >= 30)
for (const name of categories)
  assert(
    items.some((v) => v.category === name),
    name,
  )
for (const item of items) assert(categories.includes(item.category), item.id)
for (const v of records) {
  assert.match(v.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
  assert.equal(v.slug, v.id)
  assert(Number.isInteger(v.likes) && v.likes >= 0 && Number.isFinite(Date.parse(v.createdAt)))
  assert(typeof v.featured === 'boolean' && Array.isArray(v.tags))
  for (const value of [
    v.name,
    v.category,
    v.author,
    v.description,
    v.html,
    v.overview.purpose,
    v.overview.usage,
    v.overview.customization,
    v.overview.responsive,
  ]) {
    assert(typeof value === 'string' && value.trim(), v.id)
  }
  assert(v.overview.features.length && v.overview.technologies.length, v.id)
  assert(typeof v.css === 'string' && typeof v.javascript === 'string')
  if (v.javascript)
    execFileSync(process.execPath, ['--input-type=commonjs', '--check'], { input: v.javascript })
}
function luminance(hex) {
  return hex.match(/[a-f\d]{2}/gi).reduce((sum, pair, i) => {
    const c = parseInt(pair, 16) / 255
    const linear = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    return sum + linear * [0.2126, 0.7152, 0.0722][i]
  }, 0)
}
for (const t of themes) {
  assert.match(t.id, /^[a-z]+$/)
  for (const k of ['bg', 'stage', 'raise', 'hover', 'ink', 'ink2', 'tone', 'line'])
    assert.match(t.colors[k], /^#[0-9a-f]{6}$/i)
  for (const text of ['ink', 'ink2', 'tone']) {
    for (const surface of ['bg', 'stage', 'raise', 'hover']) {
      const a = luminance(t.colors[text]) + 0.05
      const b = luminance(t.colors[surface]) + 0.05
      assert(Math.max(a / b, b / a) >= 4.5, `${t.id} ${text}/${surface} contrast below 4.5:1`)
    }
  }
}
for (const icon of icons) assert(/^[a-z]+$/.test(icon.name) && icon.category && /^m/i.test(icon.path))
for (const [path, classes] of [
  [
    'style.css',
    [
      'pill-main',
      'hero-grid',
      'round',
      'text-ink',
      'grid',
      'step',
      'gap-3',
      'min-w-0',
      'items-center',
      'justify-between',
      'flex-wrap',
    ],
  ],
  ['preview-utilities', ['grid', 'gap-3', 'flex', 'justify-between', 'items-center']],
]) {
  const css = path === 'style.css' ? read(path) : block(path)
  for (const name of classes) assert(css.includes('.' + name), path + ' · ' + name)
}
for (const [, file] of read('style.css').matchAll(/url\(["']?(\.\/fonts\/[^"')]+)/g)) assert(existsSync(file), file)
const manifest = JSON.parse(read('manifest.webmanifest'))
execFileSync(process.execPath, ['--check', 'sw.js'])
const generatorFiles = readdirSync('generator', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `./${entry.parentPath}/${entry.name}`.replaceAll('\\', '/'))
const cached = [...read('sw.js').matchAll(/'(\.\/generator\/[^']+)'/g)].map((m) => m[1])
assert.deepEqual(cached.sort(), generatorFiles.sort(), 'sw.js must list every file of generator/')
for (const file of generatorFiles) {
  const text = read(file)
  assert(!text.includes('allow-same-origin') && !/\beval\(|new Function\(/.test(text), file)
}
// Importing the engine checks the syntax and the exports of all modules it uses.
await import('./generator/core/generate.js')
for (const file of generatorFiles.filter((f) => /\/(app|i18n)\.js$|\/ui\//.test(f))) execFileSync(process.execPath, ['--check', file])
assert(read('generator.html').includes("location.replace('./#/generator' + location.search)"))
execFileSync(process.execPath, ['--check', 'lenis.min.js'])
for (const { src, sizes } of [
  ...manifest.icons,
  { src: 'icons/apple-touch-icon.png', sizes: '180x180' },
]) {
  const png = readFileSync(src)
  assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), sizes, src)
}
console.log(
  `OK · ${items.length} components · ${templates.length} templates · ${themes.length} themes · ${icons.length} icons · ${badges.length} badges`,
)
