'use client'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { openDialog } from '../lib/dialog'
import { createStore, useStore } from '../lib/store'
import { norm } from '../lib/text'
import { Icon } from './icon'

export type Option = readonly [value: string, label: string]
interface OpenMenu {
  label: string
  options: readonly Option[]
  value: string
  button: HTMLButtonElement
  pick: (value: string) => void
  closed: () => void
}
const menuStore = createStore<OpenMenu | null>(null)

interface SelectProps {
  label: string
  value: string
  options: readonly Option[]
  onChange: (value: string) => void
  name?: string
  id?: string
}
// The native select keeps the value for forms and assistive scripts. A button and one shared dialog
// replace only its menu, so it follows the theme on every phone and browser.
export function Select({ label, value, options, onChange, name, id }: SelectProps) {
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const text = options.find(([v]) => v === value)?.[1] ?? ''
  function show() {
    setOpen(true)
    menuStore.set({ label, options, value, button: button.current!, pick: onChange, closed: () => setOpen(false) })
  }
  return (
    <>
      <button type="button" className="select" ref={button} aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${text}`} onClick={show}>
        <span>{text}</span>
        <Icon name="down" size={17} />
      </button>
      <select className="native" name={name} id={id} value={value} tabIndex={-1} aria-hidden="true" onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, option]) => (
          <option value={v} key={v}>
            {option}
          </option>
        ))}
      </select>
    </>
  )
}
export const toOptions = (list: Iterable<string>): Option[] => [...list].map((x) => [x, x])

// Phones get a bottom sheet from the stylesheet. Wider screens anchor the list to its button.
function place(dialog: HTMLDialogElement, button: HTMLElement) {
  dialog.style.cssText = ''
  if (innerWidth < 640) return
  const box = button.getBoundingClientRect()
  const below = innerHeight - box.bottom - 16
  const above = box.top - 16
  const up = below < 240 && above > below
  const width = Math.max(box.width, 200)
  Object.assign(dialog.style, {
    margin: 0,
    left: Math.max(8, Math.min(box.left, innerWidth - width - 8)) + 'px',
    right: 'auto',
    width: width + 'px',
    maxHeight: Math.min(380, up ? above : below) + 'px',
    top: up ? 'auto' : box.bottom + 8 + 'px',
    bottom: up ? innerHeight - box.top + 8 + 'px' : 'auto',
  })
}
export function SelectMenu() {
  const dialog = useRef<HTMLDialogElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const menu = useStore(menuStore, null)
  useEffect(() => {
    const el = dialog.current!
    if (!menu) return
    place(el, menu.button)
    openDialog(el, menu.label)
    const list = el.querySelector<HTMLElement>('[role=listbox]')!
    const current = list.querySelector<HTMLElement>('[aria-selected=true]') ?? list.querySelector<HTMLElement>('[role=option]')
    current?.focus({ preventScroll: true })
    if (current) list.scrollTop = current.offsetTop - list.offsetTop - list.clientHeight / 2 + 20
    const close = () => el.close()
    addEventListener('resize', close)
    return () => removeEventListener('resize', close)
  }, [menu])
  function closed() {
    menu?.closed()
    if (menu?.button.isConnected) menu.button.focus({ preventScroll: true })
    menuStore.set(null)
  }
  function choose(value: string) {
    dialog.current!.close()
    if (menu && menu.value !== value) menu.pick(value)
  }
  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]')]
    const at = rows.indexOf(document.activeElement as HTMLElement)
    let next = ({ ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 } as Record<string, number>)[e.key]
    if (e.key === 'Tab') {
      e.preventDefault()
      return e.currentTarget.close()
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      return rows[at]?.click()
    }
    if (next === undefined && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      typed.current = { text: (e.timeStamp - typed.current.at > 700 ? '' : typed.current.text) + norm(e.key), at: e.timeStamp }
      next = rows.findIndex((row) => norm(row.textContent ?? '').trim().startsWith(typed.current.text))
      if (next < 0) return
    }
    if (next === undefined) return
    e.preventDefault()
    rows[Math.max(0, Math.min(rows.length - 1, next))].focus()
  }
  return (
    <dialog id="options" ref={dialog} onClose={closed} onKeyDown={onKeyDown} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <p aria-hidden="true">{menu?.label}</p>
      <div role="listbox" aria-label={menu?.label}>
        {menu?.options.map(([value, label]) => (
          <div role="option" tabIndex={-1} aria-selected={value === menu.value} key={value} onClick={() => choose(value)}>
            <span>{label}</span>
            {value === menu.value && <Icon name="check" size={17} />}
          </div>
        ))}
      </div>
    </dialog>
  )
}
