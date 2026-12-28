'use client'
import { useEffect, useRef } from 'react'
import { motionQuery } from '../lib/device'
import { createMatrix } from '../lib/motion/matrix'
import { onModeChange } from '../lib/themes'
import { subscribeUserData } from '../lib/user-data'

export function Matrix() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const matrix = createMatrix(canvas.current!)
    const stops = [subscribeUserData(matrix.update), onModeChange(matrix.update)]
    motionQuery?.addEventListener('change', matrix.update)
    return () => {
      stops.forEach((stop) => stop())
      motionQuery?.removeEventListener('change', matrix.update)
      matrix.stop()
    }
  }, [])
  return <canvas id="matrix" ref={canvas} aria-hidden="true" />
}
