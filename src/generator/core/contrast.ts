// Contrast of two colours as the WCAG defines it, from 1 (the same) to 21 (black on white).
export type Rgb = [number, number, number]
export const rgb = (hex: string) => hex.match(/[a-f\d]{2}/gi)!.map((x) => parseInt(x, 16)) as Rgb
const hex = (color: number[]) => '#' + color.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const mixed = (a: Rgb, b: Rgb, share: number) => a.map((v, i) => v * share + b[i] * (1 - share)) as Rgb
export const mix = (a: string, b: string, share: number) => mixed(rgb(a), rgb(b), share)
export const luminance = (color: string | Rgb) =>
  (typeof color === 'string' ? rgb(color) : color).reduce((sum, v, i) => {
    const x = v / 255
    return sum + (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]
  }, 0)
export function contrast(a: string | Rgb, b: string | Rgb) {
  const [x, y] = [luminance(a) + 0.05, luminance(b) + 0.05]
  return Math.max(x / y, y / x)
}
// The colour nearest to `color` that reaches `least` on every surface. It moves towards black or
// white, whichever gets there first, and ends at the better one if neither does.
export function readable(color: string, surfaces: string[], least: number) {
  const worst = (c: string) => Math.min(...surfaces.map((s) => contrast(c, s)))
  if (worst(color) >= least) return color
  for (let share = 0.98; share >= 0; share -= 0.02)
    for (const end of ['#000000', '#ffffff']) {
      const next = hex(mix(color, end, share))
      if (worst(next) >= least) return next
    }
  return worst('#000000') > worst('#ffffff') ? '#000000' : '#ffffff'
}
