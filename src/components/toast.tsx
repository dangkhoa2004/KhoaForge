'use client'
import { toastStore } from '../lib/feedback'
import { useStore } from '../lib/store'

const NONE = { text: '', visible: false }
export function Toast() {
  const { text, visible } = useStore(toastStore, NONE)
  return (
    <div id="toast" role="status" className={visible ? 'visible' : undefined}>
      {text}
    </div>
  )
}
