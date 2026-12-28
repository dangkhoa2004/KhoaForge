import type { IconRecord } from '../../lib/types.ts'
import { ICON_IDS } from './library.ts'

export const ICON_SIZES = [16, 20, 24, 32, 48]
export const ICON_STROKES = [1, 1.5, 1.7, 2, 2.5]
export const ICON_COLORS = ['currentColor', 'accent', 'muted']
export { ICON_IDS }
interface Look {
  size?: number
  stroke?: number
  color?: string
  attributes?: string
}
export const iconSvg = ({ path }: Pick<IconRecord, 'path'>, { size = 24, stroke = 1.7, color = 'currentColor', attributes = '' }: Look = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${attributes || `width="${size}" height="${size}"`} viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
