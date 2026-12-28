import { settleScroll } from './scroll.ts'

export function openDialog(dialog: HTMLDialogElement, label?: string) {
  if (label) dialog.setAttribute('aria-label', label)
  const root = document.documentElement
  // Measure before locking scroll. Short pages and overlay scrollbars need no gutter.
  root.toggleAttribute('data-lock-gutter', innerWidth > root.clientWidth)
  if (!dialog.open) dialog.showModal()
  settleScroll()
}
// A click on the backdrop reaches the dialog itself, but outside its box.
export function isOutside(dialog: HTMLDialogElement, event: { target: EventTarget | null; clientX: number; clientY: number }) {
  if (event.target !== dialog) return false
  const { left, right, top, bottom } = dialog.getBoundingClientRect()
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
}
