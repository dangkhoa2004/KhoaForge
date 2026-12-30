'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { startAccount } from '../lib/account/account'
import { isStill, motionQuery, whenIdle } from '../lib/device'
import { onSaveFailed } from '../lib/user-data'
import { toast } from '../lib/feedback'
import { listenForInstall } from '../lib/install'
import { replay } from '../lib/motion/icons'
import { ripple } from '../lib/motion/ripple'
import { BASE, fromHash } from '../lib/routes'
import { openPagesAtTop, receiveWheel, updateSmoothScroll } from '../lib/scroll'
import { shieldScroll } from '../lib/scroll-shield'
import { startThemes } from '../lib/themes'
import { rememberPath } from '../lib/visited'

// Behaviour of the whole site that belongs to no single part.
export function SiteEffects() {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const abort = new AbortController()
    const { signal } = abort
    const stops = [startThemes(), onSaveFailed(() => toast('Không thể lưu. Kiểm tra quyền và dung lượng trình duyệt.')), listenForInstall()]
    motionQuery?.addEventListener('change', updateSmoothScroll, { signal })
    addEventListener('message', receiveWheel, { signal })
    // Links of the old site keep working when someone pastes one into an open tab.
    addEventListener('hashchange', () => {
      const target = fromHash(location.hash)
      if (target) router.replace(target)
    }, { signal })
    document.addEventListener('pointerover', (e) => e.pointerType !== 'touch' && ripple(e), { signal })
    document.addEventListener('pointerdown', (e) => e.pointerType === 'touch' && ripple(e), { signal })
    document.addEventListener('click', (e) => {
      const svg = (e.target as Element).closest('button,a')?.querySelector(':scope > .kf')
      if (svg && !isStill()) replay(svg)
    }, { signal })
    document.addEventListener('animationend', (e) => {
      if (e.animationName.startsWith('kf-')) (e.target as Element).closest('.kf')?.classList.remove('play')
    }, { signal })
    shieldScroll(signal)
    openPagesAtTop(signal)
    textZoom()
    stops.push(whenIdle(startAccount))
    // It stores the whole site for offline visits, which must not slow down the page that is open.
    if (process.env.NODE_ENV === 'production') stops.push(whenIdle(() => navigator.serviceWorker?.register(BASE + '/sw.js').catch(console.warn), 4000))
    return () => {
      abort.abort()
      stops.forEach((stop) => stop())
    }
  }, [router])

  useEffect(() => rememberPath(pathname), [pathname])
  return null
}

// Android in-app browsers multiply every font size by the phone's text setting.
function textZoom() {
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;font-size:20px'
  document.body.append(probe)
  const zoom = parseFloat(getComputedStyle(probe).fontSize) / 20 || 1
  probe.remove()
  document.documentElement.style.setProperty('--zoom', String(Math.max(1, zoom)))
}
