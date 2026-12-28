'use client'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { observeStage } from '../lib/previews'
import { useMode } from '../lib/themes'
import type { DesignComponent } from './design'

// A live thumbnail of a design. The component inside comes and goes with the scroll position.
export function Stage({ id }: { id: string }) {
  const stage = useRef<HTMLDivElement>(null)
  const [Design, setDesign] = useState<DesignComponent | null>(null)
  const mode = useMode()
  useEffect(() => observeStage(stage.current!, id, (design) => flushSync(() => setDesign(() => design))), [id])
  return (
    <div className="stage" ref={stage} data-preview={id}>
      {Design && <Design mode={mode} className="mini" />}
    </div>
  )
}
