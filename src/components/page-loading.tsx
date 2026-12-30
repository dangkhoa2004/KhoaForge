'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'
import { endPageLoad, onLinkClick, pageLoad } from '../lib/page-load'
import { withoutSlash } from '../lib/routes'
import { holdScroll } from '../lib/scroll'
import { useStore } from '../lib/store'
import { PageSkeleton } from './skeleton'

// Covers the old page with the shape of the next one. The old page stays as it is underneath
// and does not scroll.
export function PageLoading() {
  const pathname = usePathname()
  const load = useStore(pageLoad, null)
  useLayoutEffect(endPageLoad, [pathname])
  useEffect(() => {
    // After the router, which listens further inside.
    addEventListener('click', onLinkClick)
    addEventListener('popstate', endPageLoad)
    return () => {
      removeEventListener('click', onLinkClick)
      removeEventListener('popstate', endPageLoad)
      endPageLoad()
    }
  }, [])
  const shown = load?.from === withoutSlash(pathname) ? load : null
  const loading = !!shown
  useLayoutEffect(() => (loading ? holdScroll() : undefined), [loading])
  return (
    <>
      <p className="sr-only" role="status">
        {shown && 'Đang tải trang…'}
      </p>
      {shown && (
        <div className="page-loading" aria-hidden="true" data-skeleton="page">
          <div className="wrap">
            <PageSkeleton {...shown} />
          </div>
        </div>
      )}
    </>
  )
}
