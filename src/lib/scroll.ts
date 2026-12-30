import Lenis from 'lenis'
import { isLite, isStill } from './device.ts'

// Eased wheel scrolling. Touch keeps the native feel, and the browser scrolls by itself when
// motion is reduced or lite mode is on.
let lenis: Lenis | null = null
const dialogOpen = () => !!document.querySelector('dialog[open]')

export function updateSmoothScroll() {
  const on = !isStill() && !isLite()
  if (on === !!lenis) return
  if (!on) {
    lenis?.destroy()
    lenis = null
    return
  }
  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.09,
    allowNestedScroll: true,
    // An open dialog locks the page and scrolls its own content.
    prevent: dialogOpen,
  })
}
// Stops any momentum where the page is now. Starting again reads the position. Lenis.scrollTo would
// ignore the next scroll event, and the wheel would then lead back to an old position.
export function settleScroll() {
  lenis?.stop()
  lenis?.start()
}
// Shows a page that just arrived from its start, or from the place its address names.
export function startAtTop() {
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1))
  if (target) target.scrollIntoView({ behavior: 'instant' })
  else scrollTo({ top: 0, behavior: 'instant' })
  settleScroll()
  // The new page has another height, which Lenis would notice only a moment later.
  lenis?.resize()
}
// Keeps the wheel from moving the old page, which nobody sees below the shape of the next one.
export function holdScroll() {
  lenis?.stop()
  return () => lenis?.start()
}
// The browser would glide to the old position when a visitor goes back or forward, but every page
// opens at its start. Reloading, and coming back from another site, still leads to the same place.
export function openPagesAtTop(signal: AbortSignal) {
  const manual = () => (history.scrollRestoration = 'manual')
  if (document.readyState === 'complete') manual()
  addEventListener('pageshow', manual, { signal })
  addEventListener('pagehide', () => (history.scrollRestoration = 'auto'), { signal })
}

// The wheel never leaves an iframe, so previews hand over what they cannot scroll themselves.
export function receiveWheel({ data, source }: MessageEvent) {
  if (!Array.isArray(data?.wheel)) return
  const frame = [...document.querySelectorAll('iframe')].find((f) => f.contentWindow === source)
  const [deltaX, deltaY, deltaMode] = data.wheel.map(Number)
  if (!frame || ![deltaX, deltaY].every(Number.isFinite)) return
  if (lenis) frame.dispatchEvent(new WheelEvent('wheel', { deltaX, deltaY, deltaMode, bubbles: true, cancelable: true }))
  else if (!dialogOpen()) scrollBy({ top: deltaY, behavior: 'instant' })
}
const BRIDGE = `<script>addEventListener('load',()=>addEventListener('wheel',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
  const page=document.scrollingElement
  for(let n=e.target;n instanceof Element;n=n.parentElement){
    if(n.scrollHeight<=n.clientHeight)continue
    const flow=getComputedStyle(n).overflowY
    if(n===page?flow==='hidden':flow!=='auto'&&flow!=='scroll')continue
    if(e.deltaY<0?n.scrollTop>0:n.scrollTop+n.clientHeight<n.scrollHeight-1)return
  }
  e.preventDefault()
  parent.postMessage({wheel:[e.deltaX,e.deltaY,e.deltaMode]},'*')
},{passive:false}))</script>`
export const wheelBridge = () => (lenis ? BRIDGE : '')
