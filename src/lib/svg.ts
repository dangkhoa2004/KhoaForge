export interface SvgLook {
  size: number
  color: string
  stroke: number
}
// The source of an icon, as people copy it.
export const iconSvg = (path: string, { size, color, stroke }: SvgLook) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
