import { memo, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Theme } from '../../generator/types'
import { observeStage } from '../../lib/previews'
import type { DesignComponent } from '../design'

// Thumbnails are the real designs, in the colours of the theme.
export const Thumbnail = memo(function Thumbnail({ id, theme }: { id: string; theme: Theme }) {
  const box = useRef<HTMLSpanElement>(null)
  const [Design, setDesign] = useState<DesignComponent | null>(null)
  const { scheme, colors } = theme
  useEffect(() => observeStage(box.current!, id, (design) => flushSync(() => setDesign(() => design))), [id])
  return (
    <span className="g-thumb" data-thumb={id} ref={box} aria-hidden inert>
      {Design && <Design mode={scheme} colors={colors} />}
    </span>
  )
})
