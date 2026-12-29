import { isLite, isStill } from '../device.ts'
import { toast } from '../feedback.ts'
import { currentMode, setTheme, transitionAt } from '../themes.ts'
import { createLampCanvas, type Pose } from './lamp-canvas.ts'

// The lamp in the header: a bulb on a cord and a pull chain, simulated as two hanging weights.
interface Weight {
  x: number
  y: number
  vx: number
  vy: number
}
interface Point {
  x: number
  y: number
}
const GRAVITY = 1900

// Pulls a weight back when it is farther from its anchor than the cord is long.
function tighten(o: Weight, anchor: Point, length: number, stiffness: number, damping: number, dt: number) {
  const dx = o.x - anchor.x
  const dy = o.y - anchor.y
  const d = Math.hypot(dx, dy) || 1
  if (d <= length) return
  const ux = dx / d
  const uy = dy / d
  const force = stiffness * (d - length) + damping * (o.vx * ux + o.vy * uy)
  o.vx -= force * ux * dt
  o.vy -= force * uy * dt
}

export function createLamp(lamp: HTMLElement, slot: HTMLElement) {
  const part = <T extends Element>(id: string) => lamp.querySelector<T>('#' + id)!
  const pull = part<HTMLButtonElement>('pull')
  const [cord, bulb, chain, knob] = ['cord', 'bulb', 'chain', 'knob'].map((id) => part<SVGElement>(id))
  const canvas = createLampCanvas(part<HTMLCanvasElement>('swing'), lamp)
  const abort = new AbortController()
  const { signal } = abort

  const weight: Weight = { x: 9, y: -14, vx: 0, vy: 0 }
  const handle: Weight = { x: 28, y: 4, vx: 0, vy: 0 }
  // 0 is the small lamp in the bar, 1 the large one that hangs over the home page.
  let size = 0
  let anchorX = 0
  let drag: Point | null = null
  let from: (Point & { px: number; py: number }) | null = null
  // How far the chain is pulled beyond its length.
  let over = 0
  let peek = 0
  let running = false
  let last = 0
  let calm = 0
  // Kept by the scroll and resize listeners. Reading scrollY or innerWidth in the animation loop
  // would force a synchronous layout on every frame.
  let top = scrollY
  let width = innerWidth
  let hero = false
  // Whether the canvas shows the lamp and not the SVG.
  let swinging = false

  function goal() {
    if (width >= 1024 && hero && top < 160) return 1
    if (performance.now() < peek || drag) return width < 768 ? 0.2 : 0.5
    return 0
  }
  const measures = () => ({ length: 16 + 104 * size, scale: 1 + 0.9 * size, reach: 62 + 24 * size })
  // Where the chain hangs from the bulb.
  function hook(scale: number): Point {
    const l = Math.hypot(weight.x, weight.y) || 1
    const ux = weight.x / l
    const uy = weight.y / l
    return { x: weight.x + (uy * 15 + ux * 4) * scale, y: weight.y + (-ux * 15 + uy * 4) * scale }
  }
  function step(dt: number) {
    size += (goal() - size) * (1 - Math.exp(-dt * 5))
    const { length, scale, reach } = measures()
    const n = 6
    const h = dt / n
    for (let i = 0; i < n; i++) {
      weight.vy += GRAVITY * h
      tighten(weight, { x: 0, y: 0 }, length, 900, 16, h)
      const at = hook(scale)
      if (drag) {
        const dx = drag.x - at.x
        const dy = drag.y - at.y
        const d = Math.hypot(dx, dy) || 1
        const m = d > reach ? reach + 90 * (1 - Math.exp(-(d - reach) / 90)) : d
        Object.assign(handle, { x: at.x + (dx / d) * m, y: at.y + (dy / d) * m, vx: 0, vy: 0 })
        over = m - reach
        if (over > 0) {
          weight.vx += (dx / d) * over * 260 * h
          weight.vy += (dy / d) * over * 260 * h
        }
      } else {
        handle.vy += GRAVITY * h
        tighten(handle, at, reach, 700, 12, h)
        const drop = Math.exp(-3.8 * h)
        handle.vx *= drop
        handle.vy *= drop
        handle.x += handle.vx * h
        handle.y += handle.vy * h
      }
      const drop = Math.exp(-3 * h)
      weight.vx *= drop
      weight.vy *= drop
      weight.x += weight.vx * h
      weight.y += weight.vy * h
    }
  }
  function draw() {
    const { scale, reach } = measures()
    const at = hook(scale)
    const X = 60
    const sag = Math.max(0, reach - Math.hypot(handle.x - at.x, handle.y - at.y)) * 0.6
    const pose: Pose = {
      cord: `M${X} -40L${X} 0L${X + weight.x} ${weight.y}`,
      bulb: { x: X + weight.x, y: weight.y, angle: -Math.atan2(weight.x, weight.y) * 57.3, scale },
      chain: `M${X + at.x} ${at.y}Q${X + (at.x + handle.x) / 2} ${(at.y + handle.y) / 2 + sag} ${X + handle.x} ${handle.y}`,
      knob: { x: X + handle.x, y: handle.y },
    }
    if (swinging) return canvas.draw(pose)
    cord.setAttribute('d', pose.cord)
    bulb.setAttribute('transform', `translate(${pose.bulb.x} ${pose.bulb.y}) rotate(${pose.bulb.angle}) scale(${scale})`)
    chain.setAttribute('d', pose.chain)
    knob.setAttribute('cx', String(pose.knob.x))
    knob.setAttribute('cy', String(pose.knob.y))
    const y = Math.min(weight.y, handle.y) - 4
    const center = size < 0.1 ? 0 : (weight.x + handle.x) / 2
    pull.style.transform = `translate(${X + center - 24}px,${y}px)`
    pull.style.height = Math.max(44, Math.max(handle.y, weight.y) + 16 - y) + 'px'
    lamp.classList.toggle('ready', !!drag && over > 30)
  }
  // The small lamp swings along while the page scrolls. The SVG is there for everything else: the
  // large lamp, a hand on the chain, and the light going on.
  function swing(on: boolean) {
    if (on === swinging) return
    swinging = on
    if (on) canvas.start()
    lamp.classList.toggle('swinging', on)
  }
  const small = () => size < 0.1 && !goal() && !drag && performance.now() > peek
  function rest() {
    swing(false)
    if (isStill()) peek = 0
    size = goal()
    const { length, scale, reach } = measures()
    Object.assign(weight, { x: 0, y: length + 2, vx: 0, vy: 0 })
    const at = hook(scale)
    Object.assign(handle, { x: at.x, y: at.y + reach + 2, vx: 0, vy: 0 })
    draw()
  }
  function loop(now: number) {
    if (signal.aborted) return
    if (isStill()) {
      running = false
      return rest()
    }
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000))
    last = now
    step(dt)
    swing(small())
    draw()
    const speed = Math.abs(weight.vx) + Math.abs(weight.vy) + Math.abs(handle.vx) + Math.abs(handle.vy)
    calm = speed < 3 && Math.abs(goal() - size) < 0.004 ? calm + 1 : 0
    if (!drag && performance.now() > peek && calm > 6) {
      running = false
      swing(false)
      draw()
    } else requestAnimationFrame(loop)
  }
  function wake() {
    if (isStill()) return rest()
    if (running) return
    running = true
    last = performance.now()
    requestAnimationFrame(loop)
  }
  // Moves the lamp above its gap in the header.
  function place() {
    width = innerWidth
    top = scrollY
    hero = !!document.querySelector('.hero')
    if (!lamp.style.translate) rest()
    const box = slot.getBoundingClientRect()
    anchorX = box.left + box.width / 2
    lamp.style.translate = `${anchorX - 60}px 0`
    lamp.dataset.ready = ''
    wake()
  }
  function flip() {
    const next = currentMode() === 'dark' ? 'light' : 'dark'
    lamp.classList.remove('flicker')
    if (!isStill() && !isLite()) {
      lamp.style.viewTransitionName = 'lamp'
      lamp.classList.add('flicker')
    }
    const y = weight.y + 22 * measures().scale
    transitionAt(anchorX + weight.x, y, next, () => setTheme(next), () => (lamp.style.viewTransitionName = ''))
  }

  let pulled = false
  pull.addEventListener('pointerdown', (e) => {
    if (e.button) return
    pulled = false
    from = { x: e.clientX, y: e.clientY, px: handle.x, py: handle.y }
    pull.setPointerCapture(e.pointerId)
  }, { signal })
  pull.addEventListener('pointermove', (e) => {
    if (!from) return
    const dx = e.clientX - from.x
    const dy = e.clientY - from.y
    if (!drag && Math.hypot(dx, dy) < 5) return
    pulled = true
    drag = { x: from.px + dx, y: from.py + dy }
    if (isStill()) over = dy
    else wake()
  }, { signal })
  function release(done: boolean) {
    if (drag) {
      const hit = done && over > 30
      drag = null
      over = 0
      peek = performance.now() + 1500
      wake()
      if (hit) setTimeout(flip, 70)
    }
    from = null
  }
  pull.addEventListener('pointerup', () => release(true), { signal })
  pull.addEventListener('pointercancel', () => release(false), { signal })
  // Only pulling the chain changes the theme. A tap swings the lamp and explains how to pull.
  // Keyboards and screen readers cannot pull, so Enter (detail is 0) works for them.
  pull.addEventListener('click', (e) => {
    if (pulled && e.detail) {
      pulled = false
      return
    }
    if (e.detail) {
      peek = performance.now() + 900
      weight.vx += 90
      wake()
      return toast('Kéo dây đèn xuống rồi thả để đổi sáng, tối.')
    }
    peek = performance.now() + 1700
    handle.vy += 900
    weight.vx += 60
    wake()
    setTimeout(flip, isStill() ? 0 : 170)
  }, { signal })
  addEventListener('scroll', () => {
    const moved = scrollY - top
    top = scrollY
    if (!moved) return
    const most = 30 + 90 * size
    weight.vx = Math.max(-most, Math.min(most, weight.vx + moved * 0.5))
    wake()
  }, { passive: true, signal })
  addEventListener('resize', place, { signal })
  void document.fonts.ready.then(() => signal.aborted || place())

  return { place, stop: () => abort.abort() }
}
