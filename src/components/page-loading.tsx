'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'
import { endPageLoad, onLinkClick, pageLoad } from '../lib/page-load'
import { withoutSlash } from '../lib/routes'
import { useStore } from '../lib/store'
import { PageSkeleton } from './skeleton'

// Covers the old page with the shape of the next one. The old page stays as it is underneath, so
// its scroll position is still right when the visitor comes back.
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
