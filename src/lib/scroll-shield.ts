import { media } from './device.ts'

// While the page rushes past, every card under a resting pointer would start its hover effects and
// stop them again. Nobody sees those, but they take most of the time of a frame. So an empty layer
// keeps the pointer off the page until the page is slow enough to aim at something. Only the wheel
// does this: after a jump to some place, a click there has to work at once.
const FAST = 5
export function shieldScroll(signal: AbortSignal) {
  if (!media('(hover: hover)')?.matches) return
  const shield = document.createElement('div')
  shield.className = 'scroll-shield'
  shield.setAttribute('aria-hidden', 'true')
  document.body.append(shield)
  let top = scrollY
  let slow = 0
  let running = false
  let wheel = -Infinity
  const set = (on: boolean) => shield.toggleAttribute('data-on', on)
  function watch() {
    const moved = Math.abs(scrollY - top)
    top = scrollY
    slow = moved < FAST ? slow + 1 : 0
    if (!slow) set(true)
    running = slow < 3 && !signal.aborted
    if (running) requestAnimationFrame(watch)
    else set(false)
  }
  addEventListener('scroll', () => {
    if (running || performance.now() - wheel > 1000) return
    running = true
    slow = 0
    requestAnimationFrame(watch)
  }, { passive: true, signal })
  addEventListener('wheel', () => (wheel = performance.now()), { passive: true, capture: true, signal })
  signal.addEventListener('abort', () => shield.remove())
}
