import type { ComponentProps } from 'react'
import { Icon, type UiIcon } from './icon'

type ButtonProps = ComponentProps<'button'>
export function Button({ icon, children, className = 'pill pill-soft', ...props }: ButtonProps & { icon?: UiIcon }) {
  return (
    <button type="button" className={className} {...props}>
      {icon && <Icon name={icon} size={17} lively />}
      {children}
    </button>
  )
}
// A round button that shows only an icon, so it always needs a label.
export function IconButton({ icon, label, size = 19, ...props }: ButtonProps & { icon: UiIcon; label: string; size?: number }) {
  return (
    <button type="button" className="ib" aria-label={label} title={label} {...props}>
      <Icon name={icon} size={size} lively />
    </button>
  )
}
