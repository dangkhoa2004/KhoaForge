import assert from 'node:assert/strict'
import test from 'node:test'
import { BADGES, TONES } from '../../src/generator/catalog/badges.ts'
import { ICONS } from '../../src/generator/catalog/library.ts'
import { customTheme, fixColors, newTheme, THEMES, TOKENS, weakPairs } from '../../src/generator/catalog/themes.ts'
import { NPM } from '../../src/generator/catalog/versions.ts'
import { contrast, mix, type Rgb } from '../../src/generator/core/contrast.ts'

type Color = string | Rgb

test('every theme defines every token with readable contrast', () => {
  for (const { id, colors: c } of THEMES) {
    assert.deepEqual(Object.keys(c).sort(), [...TOKENS].sort(), id)
    const atLeast = (min: number, a: Color, b: Color, what: string) => assert(contrast(a, b) >= min, `${id} ${what}: ${contrast(a, b).toFixed(2)}`)
    for (const surface of ['canvas', 'card'] as const) {
      atLeast(7, c.text, c[surface], 'text on ' + surface)
      atLeast(4.5, c.muted, c[surface], 'muted on ' + surface)
      atLeast(3, c.accent, c[surface], 'focus ring on ' + surface)
    }
    atLeast(4.5, c['on-accent'], c.accent, 'button')
    for (const tone of TONES) {
      atLeast(4.5, c[tone], c.canvas, tone + ' outline badge')
      atLeast(4.5, c[tone], mix(c[tone], c.canvas, 0.1), tone + ' soft badge')
      atLeast(4.5, c.canvas, c[tone], tone + ' solid badge')
    }
  }
})

test('unreadable colours of an own theme are found and repaired', () => {
  for (const base of THEMES) assert.deepEqual(weakPairs(newTheme(base, [], 'x')!.colors), [], base.id)
  const own = newTheme(THEMES[0], [], 'x')!
  for (const canvas of ['#ffffff', '#000000', '#ffe600', '#101820', '#3a0ca3']) {
    const colors = { ...own.colors, canvas, card: canvas, soft: canvas, text: canvas, muted: canvas, accent: canvas }
    assert.deepEqual(new Set(weakPairs(colors).map((x) => x.color)), new Set(['text', 'muted', 'accent']))
    const fixed = fixColors(colors)
    assert.deepEqual(weakPairs(fixed), [], canvas)
    const { colors: all } = customTheme({ ...own, colors: fixed })
    assert(contrast(all['on-accent'], all.accent) >= 4.5, canvas)
    for (const tone of ['success', 'warning', 'error', 'info'] as const) assert(contrast(all[tone], canvas) >= 4.5, canvas + tone)
  }
})

test('icons are plain drawings', () => {
  for (const { name, category, path } of ICONS) {
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert(category && /^[\w\s.,+-]+$/.test(path), name)
  }
})

test('versions are exact', () => {
  for (const [name, version] of Object.entries(NPM)) assert.match(version, /^\d+\.\d+\.\d+$/, name)
})

test('badges have unique IDs', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, 12)
})
