'use client'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type ComponentType } from 'react'
import { openPage, type DesignSource, type Look } from '../lib/design-page'
import { isStill } from '../lib/device'
import { fitPage } from '../lib/preview-size'

export interface DesignProps extends Look {
  className?: string
}
export type DesignComponent = ComponentType<DesignProps>

// Makes a React component of a design. Every file in src/designs calls it once.
export function design(source: DesignSource): DesignComponent {
  function Design({ mode, colors, className = '' }: DesignProps) {
    const host = useRef<HTMLDivElement>(null)
    const page = useRef<ReturnType<typeof openPage>>(null)
    const open = useEffectEvent(() => openPage(host.current!, source, { card: true, still: isStill(), mode, colors }))
    useLayoutEffect(() => {
      // Its script may measure the page as soon as it runs.
      if (host.current!.classList.contains('mini')) fitPage(host.current!)
      page.current = open()
      return page.current.close
    }, [])
    // A theme changes the colours. The design does not start again.
    useEffect(() => page.current!.paint({ mode, colors }), [mode, colors])
    // Pointer users can try the design here. Keyboard users get it on the detail page.
    return (
      <div
        ref={host}
        className={'design ' + className}
        role="group"
        aria-label={source.name}
        tabIndex={-1}
        data-width={source.size[0]}
        data-height={source.size[1]}
      />
    )
  }
  return Design
}
