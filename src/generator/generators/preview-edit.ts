// Runs inside the preview, before the scripts of the items. In edit mode a click reports what was
// clicked instead of using it. The numbers match core/edits.ts.
export const EDIT_SCRIPT = `{
const known = new WeakMap();
const parts = {};
const isText = (node) => node.nodeType === 3 && node.nodeValue.trim() !== '';
for (const root of document.querySelectorAll('[data-item]')) {
  const item = root.dataset.item;
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (isText(walker.currentNode)) texts.push(walker.currentNode);
  [texts, [...root.querySelectorAll('*')]].forEach((list) => list.forEach((node, i) => known.set(node, i)));
  parts[item] = { root, texts };
}
const post = (message) => parent.postMessage(message, '*');
let editing = false;
let picked = null;
let over = null;

const mark = (style) => {
  const box = document.createElement('div');
  box.style.cssText = 'all:initial;position:fixed;z-index:2147483647;pointer-events:none;display:none;border-radius:6px;' + style;
  return box;
};
const chosen = mark('outline:2px solid #2563eb;outline-offset:3px;box-shadow:0 0 0 5px #fff8');
const hover = mark('outline:2px dashed #2563eb;outline-offset:3px');
const boxOf = (node) => {
  if (node.nodeType !== 3) return node.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect();
};
function draw() {
  if (!editing) return;
  for (const [box, node] of [[chosen, picked], [hover, over === picked ? null : over]]) {
    const area = node?.isConnected ? boxOf(node) : null;
    box.style.display = area?.width ? 'block' : 'none';
    if (area) Object.assign(box.style, { left: area.left + 'px', top: area.top + 'px', width: area.width + 'px', height: area.height + 'px' });
  }
  requestAnimationFrame(draw);
}

const textsIn = (element) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walker.nextNode()) if (isText(walker.currentNode)) found.push(walker.currentNode);
  return found;
};
// The text at a point, or else the element there.
function at({ target, clientX: x, clientY: y }) {
  if (!(target instanceof Element) || !target.closest('[data-item]')) return null;
  for (const node of target.childNodes) {
    if (!isText(node)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if ([...range.getClientRects()].some((r) => x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3)) return node;
  }
  const inside = textsIn(target);
  if (inside.length === 1 && !target.matches('[data-item]')) return inside[0];
  return target.closest('svg [data-picture], [data-picture]') ?? outerDrawing(target) ?? target;
}
function outerDrawing(element) {
  let found = null;
  for (let svg = element.closest('svg'); svg; svg = svg.parentElement?.closest('svg')) found = svg;
  return found;
}
function report(node, clicked) {
  picked = node;
  if (!node) return;
  const element = node.nodeType === 3 ? node.parentElement : node;
  const root = element.closest('[data-item]');
  let near = element;
  while (near !== root && !known.has(near)) near = near.parentElement;
  const control = element.closest('a, button');
  const place = known.get(node);
  const hint = node.nodeType === 1 && node.hasAttribute('placeholder') && place !== undefined;
  post({
    previewPick: {
      item: root.dataset.item,
      key: hint ? 'p' + place : node.nodeType === 3 && place !== undefined ? String(place) : null,
      text: node.nodeType === 3 ? node.nodeValue.trim().replace(/\\s+/g, ' ') : '',
      element: near === root ? -1 : known.get(near),
      // Whether a script has made the button around it.
      made: !!control && root.contains(control) && !known.has(control),
      clicked,
    },
  });
}
// Empty areas can hold a picture. Tiny ones are only decoration.
const CONTROLS = 'input, select, textarea, canvas, button, a, svg, br, hr, table, progress, meter';
const isBlank = (node) => known.has(node) && !node.textContent.trim() && !node.closest(CONTROLS) && !node.querySelector(CONTROLS);
const isArea = (node) => isBlank(node) && !isBlank(node.parentElement) && Math.min(node.offsetWidth, node.offsetHeight) >= 48;
// Everything that can be edited and is visible now, from top to bottom.
function stops() {
  return Object.values(parts).flatMap(({ root }) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const found = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const wanted = node.nodeType === 3 ? isText(node) && !node.parentElement.closest('script, style, textarea, option') : node.matches('[placeholder], [role=img], [data-picture]') || (node.localName === 'svg' && outerDrawing(node) === node) || isArea(node);
      if (wanted && boxOf(node).width) found.push(node);
    }
    return found;
  });
}
function step(by) {
  const list = stops();
  const from = list.indexOf(picked);
  const next = list[from < 0 ? (by > 0 ? 0 : list.length - 1) : (from + by + list.length) % list.length];
  if (!next) return;
  (next.nodeType === 3 ? next.parentElement : next).scrollIntoView({ block: 'center', behavior: 'instant' });
  report(next);
}

for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'touchstart', 'touchend', 'click', 'dblclick', 'submit', 'input', 'change'])
  addEventListener(type, (event) => {
    if (!editing || !(event.target instanceof Element) || !event.target.closest('[data-item]')) return;
    event.stopImmediatePropagation();
    // A finger still has to scroll the page.
    if (!type.startsWith('touch')) event.preventDefault();
    if (type === 'click') report(at(event), true);
  }, { capture: true, passive: false });
addEventListener('pointermove', (event) => {
  if (editing && event.pointerType === 'mouse') over = at(event);
}, true);
document.documentElement.addEventListener('pointerleave', () => (over = null));
addEventListener('keydown', (event) => {
  if (!editing) return;
  const undo = (event.ctrlKey || event.metaKey) && !event.altKey && { z: event.shiftKey ? 'redo' : 'undo', y: 'redo' }[event.key.toLowerCase()];
  if (!undo && event.key !== 'Escape') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  post({ previewKey: undo || 'close' });
}, true);
let waiting;
addEventListener('scroll', () => {
  clearTimeout(waiting);
  waiting = setTimeout(() => post({ previewScroll: scrollY }), 120);
}, { passive: true });

addEventListener('message', ({ source, data }) => {
  if (source !== parent || !data) return;
  if (typeof data.previewScrollTo === 'number') scrollTo({ top: data.previewScrollTo, behavior: 'instant' });
  if (typeof data.previewEdit === 'boolean' && data.previewEdit !== editing) {
    editing = data.previewEdit;
    document.documentElement.style.cursor = editing ? 'pointer' : '';
    if (editing) {
      document.documentElement.append(chosen, hover);
      draw();
    } else {
      chosen.remove();
      hover.remove();
      picked = over = null;
    }
  }
  if (data.previewStep) step(data.previewStep);
  if (data.previewUnpick) picked = null;
  // The new page after a change shows the same part again.
  if (data.previewPicked) {
    const { item, key, element, text } = data.previewPicked;
    const { root, texts } = parts[item] ?? {};
    if (root) picked = (key && /^\\d/.test(key) ? texts[key] : text ? textsIn(root).find((node) => node.nodeValue.trim() === text) : [...root.querySelectorAll('*')][key ? key.slice(1) : element]) ?? null;
  }
  for (const { item, key, text } of data.previewTexts ?? []) {
    const input = key[0] === 'p';
    const node = input ? [...(parts[item]?.root.querySelectorAll('*') ?? [])].find((el) => known.get(el) === Number(key.slice(1))) : parts[item]?.texts[key];
    // A script has replaced it since.
    if (!node?.isConnected) post({ previewStale: true });
    else if (input) node.placeholder = text;
    else node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), () => text);
  }
});
}`
