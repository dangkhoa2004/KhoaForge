'use client'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { openDialog } from '../lib/dialog'
import { toast } from '../lib/feedback'
import { createStore, useStore } from '../lib/store'
import { IconButton } from './button'

type Rgb = [number, number, number]
interface Hsv {
  h: number
  s: number
  v: number
}
const toRgb = (hex: string) => hex.match(/[a-f\d]{2}/gi)!.map((pair) => parseInt(pair, 16)) as Rgb
const toHex = (rgb: Rgb) => '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('')
const fromHsv = ({ h, s, v }: Hsv) =>
  [5, 3, 1].map((offset) => {
    const k = (offset + h / 60) % 6
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
  }) as Rgb
// Grey and black have no hue of their own, so they keep the previous one.
function toHsv(rgb: Rgb, hue: number): Hsv {
  const [r, g, b] = rgb
  const max = Math.max(...rgb)
  const delta = max - Math.min(...rgb)
  if (!delta) return { h: hue, s: 0, v: max / 255 }
  const sector = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return { h: (sector * 60 + 360) % 360, s: delta / max, v: max / 255 }
}

interface Picker {
  field: HTMLInputElement
  value: string
  change: (value: string) => void
}
const pickerStore = createStore<Picker | null>(null)

interface ColorFieldProps {
  value: string
  onChange: (value: string) => void
  name?: string
  // Needed where the surrounding label has other content that counts as its field.
  label?: string
}
// A native color input whose own picker is replaced by the dialog below.
export function ColorField({ value, onChange, name, label }: ColorFieldProps) {
  return (
    <input
      type="color"
      name={name}
      aria-label={label}
      value={value}
      aria-haspopup="dialog"
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => {
        e.preventDefault()
        pickerStore.set({ field: e.currentTarget, value, change: onChange })
      }}
    />
  )
}

export function ColorDialog() {
  const dialog = useRef<HTMLDialogElement>(null)
  const picker = useStore(pickerStore, null)
  useEffect(() => {
    const el = dialog.current!
    if (!picker) return
    el.style.margin = 'auto'
    openDialog(el, 'Chọn màu')
    el.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    const box = picker.field.getBoundingClientRect()
    const wide = innerWidth >= 640
    if (wide) {
      const right = box.right + 12 + el.offsetWidth <= document.documentElement.clientWidth
      Object.assign(el.style, {
        margin: '0',
        left: (right ? box.right + 10 : Math.max(8, box.left - el.offsetWidth - 10)) + 'px',
        top: Math.max(8, Math.min(box.top, innerHeight - el.offsetHeight - 8)) + 'px',
      })
    } else el.style.left = el.style.top = ''
    const close = () => wide && el.close()
    addEventListener('resize', close)
    return () => {
      removeEventListener('resize', close)
      if (el.open) el.close()
    }
  }, [picker])
  return (
    <dialog
      id="colors"
      ref={dialog}
      aria-label="Chọn màu"
      onClose={(e) => e.currentTarget.open || pickerStore.set(null)}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      {picker && <ColorPicker key={picker.value} picker={picker} close={() => dialog.current!.close()} />}
    </dialog>
  )
}
interface EyeDropperApi {
  new (): { open: () => Promise<{ sRGBHex: string }> }
}
function ColorPicker({ picker, close }: { picker: Picker; close: () => void }) {
  const [hsv, setHsv] = useState(() => toHsv(toRgb(picker.value), 0))
  const [rgb, setRgb] = useState(() => toRgb(picker.value))
  // The text of a field while someone types in it. It may be unfinished.
  const [draft, setDraft] = useState<{ field: string; text: string } | null>(null)
  const { EyeDropper } = window as { EyeDropper?: EyeDropperApi }
  const code = toHex(rgb)

  function show(next: Rgb, position: Hsv) {
    setRgb(next)
    setHsv(position)
    if (toHex(next) !== code) picker.change(toHex(next))
  }
  const move = (change: Partial<Hsv>) => {
    const next = { ...hsv, ...change }
    show(fromHsv(next), next)
  }
  const enter = (next: Rgb) => show(next, toHsv(next, hsv.h))
  function drag(e: PointerEvent<HTMLElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    move({
      s: Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)),
      v: Math.min(1, Math.max(0, (box.bottom - e.clientY) / box.height)),
    })
  }
  async function pickFromScreen() {
    try {
      const { sRGBHex } = await new EyeDropper!().open()
      enter(toRgb(sRGBHex))
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast('Không thể lấy màu trên màn hình.')
    }
  }
  const text = (field: string, value: string, type: (text: string) => void) => ({
    value: draft?.field === field ? draft.text : value,
    onFocus: (e: { currentTarget: HTMLInputElement }) => e.currentTarget.select(),
    onBlur: () => setDraft(null),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      // Focus returns to the color field, which the same key press would open again.
      e.preventDefault()
      close()
    },
    onChange: (e: { target: HTMLInputElement }) => {
      setDraft({ field, text: e.target.value })
      type(e.target.value)
    },
  })
  return (
    <div style={{ display: 'contents', '--picked': code, '--hue': `hsl(${hsv.h} 100% 50%)` } as React.CSSProperties}>
      <div className="flex items-center gap-3">
        <span className="sample" />
        <b className="grow text-sm">Chọn màu</b>
        {EyeDropper && (
          <button type="button" className="ib" aria-label="Lấy màu trên màn hình" title="Lấy màu trên màn hình" onClick={pickFromScreen}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m14 6 3-3a3 3 0 0 1 4 4l-3 3m-6-6 8 8M13 7 4 16l-1 5 5-1 9-9" />
            </svg>
          </button>
        )}
        <IconButton icon="close" size={18} label="Đóng" data-autofocus onClick={close} />
      </div>
      <div
        id="spectrum"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag(e)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && drag(e)}
      >
        <i style={{ left: hsv.s * 100 + '%', top: (1 - hsv.v) * 100 + '%' }} />
      </div>
      <input type="range" aria-label="Sắc độ" min="0" max="360" value={Math.round(hsv.h)} onChange={(e) => move({ h: e.target.valueAsNumber })} />
      <div className="grid grid-cols-[1.8fr_1fr_1fr_1fr] gap-2 mt-2">
        <label className="field">
          HEX
          <input
            maxLength={7}
            spellCheck={false}
            autoComplete="off"
            {...text('hex', code.toUpperCase(), (value) => /^#?[a-f\d]{6}$/i.test(value) && enter(toRgb(value)))}
          />
        </label>
        {['R', 'G', 'B'].map((name, i) => (
          <label className="field" key={name}>
            {name}
            <input
              inputMode="numeric"
              maxLength={3}
              {...text(name, String(rgb[i]), (value) => {
                if (/^\d+$/.test(value) && Number(value) <= 255) enter(rgb.with(i, Number(value)) as Rgb)
              })}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
