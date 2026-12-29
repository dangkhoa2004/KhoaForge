import { isStill } from '../device.ts'

export const EASE = 'cubic-bezier(.16,1,.3,1)'

// Headings enter word by word, and each word moves the way its Vietnamese tone sounds.
const MOVES = {
  level: ['-.45em 0'],
  falling: ['-.2em -.4em'],
  rising: ['-.2em .6em'],
  asking: ['0 -.35em', '0 .16em'],
  broken: ['-.1em .5em', '0 -.12em'],
  heavy: ['0 -.6em', '0 .07em'],
}
const TONES: [mark: string, tone: keyof typeof MOVES][] = [
  ['\u0301', 'rising'],
  ['\u0300', 'falling'],
  ['\u0309', 'asking'],
  ['\u0303', 'broken'],
  ['\u0323', 'heavy'],
]
function movesOf(word: string) {
  const text = word.normalize('NFD')
  return MOVES[TONES.find(([mark]) => text.includes(mark))?.[1] ?? 'level']
}
function speak(heading: Element, gap = 70) {
  if (isStill()) return
  heading.querySelectorAll('.tw').forEach((word, i) => {
    const [from, over] = movesOf(word.textContent ?? '').map((v) => `translate(${v.replace(' ', ',')})`)
    word.animate(
      [
        { opacity: 0, transform: from },
        ...(over ? [{ opacity: 1, transform: over, offset: 0.45 }] : []),
        { opacity: 1, transform: 'none' },
      ],
      { duration: over ? 1000 : 850, delay: i * gap, easing: over ? 'ease-out' : EASE, fill: 'backwards' },
    )
  })
}

// The browser puts the layers of the page together again whenever an animation ends, and while the
// page scrolls, one ends all the time. So they keep their last frame, which looks like no animation
// at all, and leave together once the page rests.
let held: Animation[] = []
let release: ReturnType<typeof setTimeout> | undefined
function letGo() {
  release = undefined
  const over = held.filter((a) => a.playState === 'finished')
  held = held.filter((a) => a.playState !== 'finished')
  for (const animation of over) animation.cancel()
  if (held.length) later()
}
function later() {
  clearTimeout(release)
  release = setTimeout(letGo, 700)
}
function hold(animation: Animation) {
  held.push(animation)
  // Each one is a layer, and too many of those are a burden, too.
  if (held.length > 160) letGo()
  else later()
}

let reveal: IntersectionObserver | undefined
// Entries side by side appear together, so watching the first of a row is enough.
const rows = new WeakMap<Element, Element[]>()
let seen = new WeakSet<Element>()
const observer = () =>
  (reveal ??= new IntersectionObserver(
    (entries, self) => {
      let order = 0
      const arrived = entries.filter((e) => e.isIntersecting)
      for (const { target } of arrived) self.unobserve(target)
      for (const target of arrived.flatMap((e) => rows.get(e.target) ?? [])) {
        if (!target.isConnected) continue
        target.classList.remove('await-entry')
        if (isStill() || target.contains(document.activeElement)) continue
        if (target.matches('h2')) speak(target)
        else
          hold(target.animate(
            [
              { opacity: 0, transform: 'translateY(28px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 550, delay: Math.min(4, order++) * 50, easing: EASE, fill: 'both' },
          ))
      }
    },
    { threshold: 0.06 },
  ))
const ENTRIES = '.section-top h2,.tile,.palette,.tool,.faq,footer nav,.shelf .box.grid>div,#symbols article'
// Hides what is further down until it scrolls into view. The first screen is there at once.
export function revealEntries(selector = ENTRIES) {
  if (isStill()) return
  const fresh = [...document.querySelectorAll(selector)].filter((el) => !seen.has(el))
  // Measures everything before the first change, so the browser lays the page out once.
  const below = fresh.map((el) => ({ el, top: el.getBoundingClientRect().top })).filter(({ top }) => top >= innerHeight)
  for (const el of fresh) seen.add(el)
  let first: { el: Element; top: number } | undefined
  for (const entry of below) {
    entry.el.classList.add('await-entry')
    if (first && first.top === entry.top && first.el.parentElement === entry.el.parentElement) rows.get(first.el)!.push(entry.el)
    else {
      first = entry
      rows.set(entry.el, [entry.el])
      observer().observe(entry.el)
    }
  }
}
// Runs once when a page appears. On the first one the heading is already on the screen.
export function enterPage(first: boolean) {
  reveal?.disconnect()
  seen = new WeakSet()
  const heading = document.querySelector('.hero h1,.intro h1')
  if (heading && !first) speak(heading, 105)
  revealEntries()
  document.querySelectorAll('.shelf>.box,.canvas').forEach((el) => el.classList.add('unfold'))
  document.querySelector('.tool')?.parentElement?.classList.add('unveil')
}

// Slides the highlight of a menu or tab row to one of its entries.
export function positionMark(box: Element, entry: HTMLElement) {
  const mark = box.querySelector<HTMLElement>('.thumb')
  if (mark)
    Object.assign(mark.style, {
      width: entry.offsetWidth + 'px',
      height: entry.offsetHeight + 'px',
      translate: `${entry.offsetLeft}px ${entry.offsetTop}px`,
    })
}
