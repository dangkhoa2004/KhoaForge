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

let reveal: IntersectionObserver | undefined
let seen = new WeakSet<Element>()
const observer = () =>
  (reveal ??= new IntersectionObserver(
    (entries, self) => {
      let order = 0
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !target.isConnected) continue
        self.unobserve(target)
        target.classList.remove('await-entry')
        if (isStill() || target.contains(document.activeElement)) continue
        if (target.matches('h2')) speak(target)
        else
          target.animate(
            [
              { opacity: 0, transform: 'translateY(28px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 550, delay: Math.min(4, order++) * 50, easing: EASE, fill: 'backwards' },
          )
      }
    },
    { threshold: 0.06 },
  ))
const ENTRIES = '.section-top h2,.tile,.palette,.tool,.faq,footer nav,.shelf .box.grid>div,#symbols article'
// Hides what has not been shown yet until it scrolls into view.
export function revealEntries(selector = ENTRIES) {
  if (isStill()) return
  for (const el of document.querySelectorAll(selector)) {
    if (seen.has(el)) continue
    seen.add(el)
    el.classList.add('await-entry')
    observer().observe(el)
  }
}
// Runs once when a page appears.
export function enterPage() {
  reveal?.disconnect()
  seen = new WeakSet()
  const heading = document.querySelector('.hero h1,.intro h1')
  if (heading) speak(heading, 105)
  revealEntries()
  document.querySelectorAll('.shelf>.box,.canvas').forEach((el) => el.classList.add('unfold'))
  document.querySelector('.tool')?.parentElement?.classList.add('unveil')
  // The document head hides entries until this moment, see head-script.ts.
  document.documentElement.classList.remove('booting')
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
