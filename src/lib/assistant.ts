import { norm } from './text.ts'
import type { Item } from './types.ts'

// "KhoaForge AI" matches keywords. A prompt can only select a design of the library and one colour.
const RULES: [RegExp, string][] = [
  [/pricing|bang gia|goi pro/, 'pro-pricing'],
  [/navbar|dieu huong/, 'floating-navbar'],
  [/dashboard|analytics|thong ke/, 'glass-dashboard'],
  [/chart|bieu do/, 'revenue-chart'],
  [/login|sign in|dang nhap/, 'email-sign-in'],
  [/hero|landing/, 'orbit-hero'],
  [/button|nut/, 'shimmer-button'],
  [/card|the /, 'glass-card'],
]
const COLORS: Record<string, string> = {
  purple: '#b084fc',
  tim: '#b084fc',
  blue: '#60a5fa',
  'xanh duong': '#60a5fa',
  green: '#55de99',
  'xanh la': '#55de99',
  red: '#fb7185',
  do: '#fb7185',
  pink: '#f49ed6',
  hong: '#f49ed6',
  orange: '#ffa755',
  cam: '#ffa755',
}
export function generate(prompt: string, components: Item[]): Item {
  const text = norm(prompt)
  const id = RULES.find(([pattern]) => pattern.test(text))?.[1]
  const source = components.find((v) => v.id === id) ?? components.find((v) => text.includes(norm(v.name))) ?? components[1]
  const accent = Object.entries(COLORS).find(([name]) => ` ${text} `.includes(` ${name} `))?.[1] ?? text.match(/#[0-9a-f]{6}\b/)?.[0]
  if (!accent) return source
  const css = source.css.replaceAll('#6540cf66', 'var(--accent)').replaceAll('#573ee689', accent + '88').replaceAll('#7535ed', accent)
  return { ...source, css: `${css}\n:root { --accent: ${accent}; }` }
}
