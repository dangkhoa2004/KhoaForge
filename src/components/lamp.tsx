'use client'
import { useEffect, useRef } from 'react'
import { createLamp } from '../lib/motion/lamp'
import { CANVAS } from '../lib/motion/lamp-canvas'
import { createStore } from '../lib/store'
import { useMode } from '../lib/themes'

// The running lamp, so that a page can move it when it appears.
export const lampStore = createStore<ReturnType<typeof createLamp> | null>(null)

export function Lamp() {
  const root = useRef<HTMLDivElement>(null)
  const on = useMode() === 'light'
  useEffect(() => {
    const lamp = createLamp(root.current!, document.querySelector<HTMLElement>('#lampSlot')!)
    lampStore.set(lamp)
    lamp.place()
    return () => {
      lampStore.set(null)
      lamp.stop()
    }
  }, [])
  // The physics adds and removes other classes on this element, so React must not own the attribute.
  useEffect(() => void root.current!.classList.toggle('on', on), [on])
  return (
    <div id="lamp" ref={root}>
      <canvas id="swing" style={{ left: -CANVAS.left, width: CANVAS.width, height: CANVAS.height }} aria-hidden="true" />
      <svg viewBox="0 0 120 260" aria-hidden="true">
        <defs>
          <radialGradient id="g-glow">
            <stop offset="0" stopColor="#ffcf4a" stopOpacity=".6" />
            <stop offset=".35" stopColor="#ffcf4a" stopOpacity=".2" />
            <stop offset="1" stopColor="#ffcf4a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path id="cord" />
        <g id="bulb">
          <circle className="glow" cy="22" r="64" fill="url(#g-glow)" />
          <path id="arm" d="M4 4h11" />
          <path className="glass" d="M-4.500 8C-4.500 12-11 14-11 22a11 11 0 0 0 22 0C11 14 4.500 12 4.500 8Z" />
          <path className="fil" d="M-3 9v14m0-4 6-6m-5 5 6 6" />
          <rect className="cap" x="-5.500" y="0" width="11" height="8.500" rx="2" />
        </g>
        <path id="chain" />
        <circle id="knob" r="5" />
      </svg>
      <button
        type="button"
        id="pull"
        aria-label={on ? 'Kéo dây tắt đèn, chuyển sang giao diện tối' : 'Kéo dây bật đèn, chuyển sang giao diện sáng'}
      />
    </div>
  )
}
