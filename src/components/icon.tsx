import { UI_ICONS, type UiIcon } from '../data/ui-icons'
import { motionOf, type Motion } from '../lib/motion/icons'

interface GlyphProps {
  path: string
  size?: number
  color?: string
  stroke?: number
  motion?: Motion
}
// Any icon of the library, drawn from its path.
export function Glyph({ path, size = 19, color = 'currentColor', stroke = 1.7, motion }: GlyphProps) {
  return (
    <svg
      className={motion && `kf kf-${motion}`}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path pathLength={motion && 1} d={path} />
    </svg>
  )
}
export type { UiIcon }
// An icon of the interface. A "lively" one moves when its button or link is hovered.
export function Icon({ name, lively, ...look }: { name: UiIcon; lively?: boolean } & Omit<GlyphProps, 'path' | 'motion'>) {
  return <Glyph path={UI_ICONS[name]} motion={lively ? motionOf(name) : undefined} {...look} />
}
