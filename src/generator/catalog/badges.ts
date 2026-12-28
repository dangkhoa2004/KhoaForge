// Selectable badges. `tone` names a colour token, so a badge follows whichever theme is active.
import type { BadgeEntry, BadgeLook, BadgeOptions, BadgeShape, BadgeSize, Tone } from '../types.ts'

export const TONES: Tone[] = ['success', 'warning', 'error', 'info', 'accent', 'text', 'muted']
export const SIZES: BadgeSize[] = ['sm', 'md', 'lg']
export const SHAPES: BadgeShape[] = ['rounded', 'pill', 'square']
const badge = (id: string, name: string, text: string, tone: Tone, look: BadgeLook, extra?: Partial<BadgeOptions>): BadgeEntry => ({ id, name, defaults: { text, tone, size: 'md', shape: 'rounded', icon: '', ...extra }, look })

export const BADGES: BadgeEntry[] = [
  badge('status', 'Status', 'Online', 'success', 'dot', { shape: 'pill' }),
  badge('success', 'Success', 'Active', 'success', 'soft'),
  badge('warning', 'Warning', 'Pending', 'warning', 'soft'),
  badge('error', 'Error', 'Failed', 'error', 'soft'),
  badge('info', 'Info', 'New', 'info', 'soft'),
  badge('primary', 'Primary', 'Featured', 'accent', 'solid'),
  badge('secondary', 'Secondary', 'Draft', 'muted', 'solid'),
  badge('outline', 'Outline', 'Beta', 'muted', 'outline'),
  badge('dot', 'Dot', 'Live', 'error', 'dot'),
  badge('pill', 'Pill', 'Popular', 'accent', 'soft', { shape: 'pill' }),
  badge('count', 'Count', '12', 'accent', 'solid', { shape: 'pill', size: 'sm' }),
  badge('custom', 'Custom Label', 'Your label', 'accent', 'outline'),
]
export function badgeOf(id: string): BadgeEntry {
  const badge = BADGES.find((b) => b.id === id)
  if (!badge) throw Error('Unknown badge: ' + id)
  return badge
}
