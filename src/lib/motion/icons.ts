// Icon motion. The same rules drive the site and the copied SVG, which carries its own <style>.
export const MOTIONS = {
  draw: ['Vẽ nét', '0%{stroke-dasharray:1 1;stroke-dashoffset:1}100%{stroke-dasharray:1 1;stroke-dashoffset:0}'],
  spin: ['Xoay', '100%{transform:rotate(360deg)}'],
  swing: ['Lắc', '20%{transform:rotate(16deg)}40%{transform:rotate(-13deg)}60%{transform:rotate(8deg)}80%{transform:rotate(-4deg)}'],
  beat: ['Nhịp đập', '20%,60%{transform:scale(1.18)}40%{transform:scale(.94)}'],
  bounce: ['Nảy', '30%{transform:translateY(-4px)}55%{transform:translateY(1px)}75%{transform:translateY(-1.5px)}'],
  shake: ['Rung', '20%,60%{transform:translateX(-2px)}40%,80%{transform:translateX(2px)}'],
  up: ['Lên', '45%{transform:translateY(-4px)}'],
  down: ['Xuống', '45%{transform:translateY(4px)}'],
  left: ['Sang trái', '45%{transform:translateX(-4px)}'],
  right: ['Sang phải', '45%{transform:translateX(4px)}'],
  fly: ['Bay', '45%{transform:translate(9px,-9px);opacity:0}46%{transform:translate(-9px,9px);opacity:0}'],
  blink: ['Chớp', '30%,70%{transform:scaleY(.12)}50%{transform:none}'],
  pop: ['Phóng', '35%{transform:scale(.78)}70%{transform:scale(1.14)}'],
} as const
export type Motion = keyof typeof MOTIONS
export const MOTION_IDS = Object.keys(MOTIONS) as Motion[]

const NAMES: Partial<Record<Motion, string>> = {
  spin: 'reset refresh sun loader settings compass globe plus close coin stop',
  swing: 'bell key lock unlock tag wrench brush gift bag signpost leaf',
  beat: 'heart flame record star spark smile bug',
  bounce: 'pin drop music thumbsup home package rain cloud',
  shake: 'trash warning blocked mute megaphone phone mobile battery',
  up: 'up arrowup upload share',
  down: 'down arrowdown download save archive',
  left: 'left back undo rewind logout',
  right: 'right arrow redo forward login truck cart play video',
  fly: 'send navigate external',
  blink: 'eye hide',
  pop: 'grid camera photo user users userplus layers palette expand collapse power toggle inspect pause',
}
const MOTION_OF = new Map(
  MOTION_IDS.flatMap((motion) => (NAMES[motion]?.split(' ') ?? []).map((name): [string, Motion] => [name, motion])),
)
export const motionOf = (name: string) => MOTION_OF.get(name) ?? 'draw'

const rules = (m: Motion, on: string) =>
  `.kf{overflow:visible}.kf-${m} path{transform-box:view-box;transform-origin:50% ${m === 'swing' ? '12%' : '50%'}}` +
  `@media (prefers-reduced-motion:no-preference){${on} path{animation:kf-${m} ${m === 'draw' ? '.9s' : '.7s'} ease-in-out}}` +
  `@keyframes kf-${m}{${MOTIONS[m][1]}}`
// A standalone SVG that animates on hover, or on tap where there is no hover.
export const animated = (svg: string, m: Motion) =>
  svg
    .replace('<svg ', `<svg class="kf kf-${m}" `)
    .replace('<path ', `<style>${rules(m, `.kf-${m}:hover`)}</style><path pathLength="1" `)
// An icon moves when the pointer is on it, on its button or link, or on a "lively" card.
export const MOTION_CSS = MOTION_IDS.map((m) =>
  rules(m, `:is(.kf-${m}:hover,:is(a,button,.lively):hover>.kf-${m},.lively:hover button>.kf-${m},.kf-${m}.play):not(.halt)`),
).join('\n')

// Restarts the motion even while the pointer is still hovering.
export function replay(svg: Element) {
  const path = svg.querySelector('path')
  svg.classList.add('halt')
  void svg.getBoundingClientRect()
  if (path) void getComputedStyle(path).animationName
  svg.classList.remove('halt')
  svg.classList.add('play')
}
