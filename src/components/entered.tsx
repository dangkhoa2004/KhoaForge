'use client'
import { useLayoutEffect } from 'react'
import { lampStore } from './lamp'
import { enterPage } from '../lib/motion/entry'
import { settleScroll } from '../lib/scroll'

let first = true

// The last element of every page. Starts the entry motion once the page is in the document.
export function Entered() {
  useLayoutEffect(() => {
    enterPage(first)
    lampStore.get()?.place()
    // After following a link, keyboards and screen readers continue at the new page, and the wheel
    // loses its momentum.
    if (!first) {
      document.querySelector('main')?.focus({ preventScroll: true })
      settleScroll()
    }
    first = false
  }, [])
  return null
}
