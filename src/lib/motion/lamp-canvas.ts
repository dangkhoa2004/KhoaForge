// Draws the lamp while it swings. Changing the SVG on every frame would make the browser put the
// layers of the whole page together again, which a long page feels. A canvas is a layer of its own.
export const CANVAS = { width: 240, height: 200, left: 60 }

export interface Pose {
  cord: string
  bulb: { x: number; y: number; angle: number; scale: number }
  chain: string
  knob: { x: number; y: number }
}
export function createLampCanvas(canvas: HTMLCanvasElement, lamp: HTMLElement) {
  const c = canvas.getContext('2d')!
  const shape = (selector: string) => new Path2D(lamp.querySelector(selector)!.getAttribute('d')!)
  const [arm, glass, wire] = ['#arm', '.glass', '.fil'].map(shape)
  const cap = new Path2D()
  cap.roundRect(-5.5, 0, 11, 8.5, 2)
  let colors = { cord: '', chain: '', knob: '', cap: '', glass: '', rim: '', wire: '' }
  let on = false
  let ratio = 0

  return {
    // Takes over from the SVG, in the colours that it has now.
    start() {
      const style = (selector: string) => getComputedStyle(lamp.querySelector(selector)!)
      colors = {
        cord: style('#cord').stroke,
        chain: style('#chain').stroke,
        knob: style('#knob').fill,
        cap: style('.cap').fill,
        glass: style('.glass').fill,
        rim: style('.glass').stroke,
        wire: style('.fil').stroke,
      }
      on = lamp.classList.contains('on')
      if (ratio === devicePixelRatio) return
      ratio = devicePixelRatio
      canvas.width = CANVAS.width * ratio
      canvas.height = CANVAS.height * ratio
    },
    draw({ cord, bulb, chain, knob }: Pose) {
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.clearRect(0, 0, CANVAS.width, CANVAS.height)
      c.translate(CANVAS.left, 0)
      const line = (path: Path2D, color: string, width: number) => {
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke(path)
      }
      c.lineCap = 'butt'
      c.lineJoin = 'miter'
      line(new Path2D(cord), colors.cord, 1.5)
      c.save()
      c.translate(bulb.x, bulb.y)
      c.rotate((bulb.angle * Math.PI) / 180)
      c.scale(bulb.scale, bulb.scale)
      if (on) {
        const glow = c.createRadialGradient(0, 22, 0, 0, 22, 64)
        glow.addColorStop(0, 'rgb(255 207 74 / .6)')
        glow.addColorStop(0.35, 'rgb(255 207 74 / .2)')
        glow.addColorStop(1, 'rgb(255 207 74 / 0)')
        c.fillStyle = glow
        c.fillRect(-64, -42, 128, 128)
      }
      line(arm, colors.cord, 1.5)
      c.fillStyle = colors.glass
      c.fill(glass)
      line(glass, colors.rim, 1.2)
      c.lineCap = c.lineJoin = 'round'
      line(wire, colors.wire, 1.2)
      c.fillStyle = colors.cap
      c.fill(cap)
      c.restore()
      c.lineCap = 'round'
      c.setLineDash([0, 5])
      line(new Path2D(chain), colors.chain, 2.6)
      c.setLineDash([])
      c.fillStyle = colors.knob
      c.beginPath()
      c.arc(knob.x, knob.y, 5, 0, 2 * Math.PI)
      c.fill()
    },
  }
}
