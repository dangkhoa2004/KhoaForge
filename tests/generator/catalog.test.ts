import assert from 'node:assert/strict'
import test from 'node:test'
import { BADGES, TONES } from '../../src/generator/catalog/badges.ts'
import { ICONS } from '../../src/generator/catalog/library.ts'
import { THEMES, TOKENS } from '../../src/generator/catalog/themes.ts'
import { NPM } from '../../src/generator/catalog/versions.ts'

type Color = string | number[]
const rgb = (hex: string) => hex.match(/[a-f\d]{2}/gi)!.map((x) => parseInt(x, 16))
const mix = (a: string, b: string, share: number) => rgb(a).map((v, i) => v * share + rgb(b)[i] * (1 - share))
const light = (c: Color) =>
  (typeof c === 'string' ? rgb(c) : c).reduce((sum, v, i) => {
    const x = v / 255
    return sum + (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]
  }, 0)
const contrast = (a: Color, b: Color) => {
  const [x, y] = [light(a) + 0.05, light(b) + 0.05]
  return Math.max(x / y, y / x)
}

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
