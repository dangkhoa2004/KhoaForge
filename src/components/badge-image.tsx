'use client'
import { useState } from 'react'

// A badge comes from another server, so its place shows a skeleton until then.
export function BadgeImage({ src, alt }: { src: string; alt: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  if (state === 'failed') return alt || 'Không tải được ảnh'
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the badge service sends small SVG files
    <img
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={'max-w-full' + (state === 'loading' ? ' bone badge-bone' : '')}
      alt={alt}
      src={src}
      // The image may have arrived before React did.
      ref={(image) => {
        if (image?.complete && state === 'loading') setState(image.naturalWidth ? 'ready' : 'failed')
      }}
      onLoad={() => setState('ready')}
      onError={() => setState('failed')}
    />
  )
}
