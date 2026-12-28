import { memo, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { themeOf } from '../../generator/catalog/themes'
import { observeStage } from '../../lib/previews'
import type { DesignComponent } from '../design'

// Thumbnails are the real designs, in the colours of the theme.
export const Thumbnail = memo(function Thumbnail({ id, theme }: { id: string; theme: string }) {
  const box = useRef<HTMLSpanElement>(null)
  const [Design, setDesign] = useState<DesignComponent | null>(null)
  const { scheme, colors } = themeOf(theme)
  useEffect(() => observeStage(box.current!, id, (design) => flushSync(() => setDesign(() => design))), [id])
  return (
    <span className="g-thumb" data-thumb={id} ref={box} aria-hidden inert>
      {Design && <Design mode={scheme} colors={colors} />}
    </span>
  )
})
