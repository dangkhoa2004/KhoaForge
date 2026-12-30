// Turns a library item, which was designed as a page of its own, into something that can live next
// to other code: its styles apply only inside its element, and its script sees only that element.
import type { LibraryItem, Plan } from '../types.ts'
import { PREVIEW_BASE } from '../catalog/library.ts'

// ----- Styles -----
// body, html and :root all become the element of the item (:scope).
const ROOT = /(^|[\s,>+~(])(?::root(?:\[data-theme(?:=[^\]]*)?\])?|html|body)(?![\w-])/g
// "*" alone leaves out the element of the item itself.
const EVERY = /((?:^|,)\s*)\*(::?[\w-]+)?(?=\s*(?:,|$))/g
const selectors = (css: string) =>
  css.replace(/([^{};]+)\{/g, (all: string, prelude: string) => /^\s*(?:\/\*[\s\S]*?\*\/\s*)*@/.test(prelude) ? all : prelude.replace(ROOT, '$1:scope').replace(EVERY, '$1:scope$2, *$2') + '{')

// Key frame names are global, so each one gets the name of its item in front.
function keyframes(css: string, id: string) {
  const names = [...new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]))]
  if (!names.length) return css
  const any = new RegExp(`(?<![\\w-])(${names.sort((a, b) => b.length - a.length).join('|')})(?![\\w-])`, 'g')
  return css
    .replace(/(@keyframes\s+)([\w-]+)/g, `$1${id}-$2`)
    .replace(/((?:^|[\s;{])animation(?:-name)?\s*:)([^;}]*)/g, (_: string, property: string, value: string) => property + value.replace(any, `${id}-$1`))
}
// vh and vw follow the place an item is shown in, so a hero also works in a small area.
const units = (css: string) =>
  css.replace(/(?<![\w.-])(\d*\.?\d+)[sld]?vh\b/g, (_: string, n) => (n === '100' ? 'var(--view-height, 100vh)' : `calc(var(--view-height, 100vh) * ${+(n / 100).toFixed(4)})`))
    .replace(/(?<![\w.-])(\d*\.?\d+)[sld]?vw\b/g, '$1cqw')

const indent = (css: string) => css.replace(/^(?=.)/gm, '  ')
export const itemClass = (item: LibraryItem) => `kf${item.kind === 'component' ? ' kf-component' : ''} kf-${item.id}${item.words ? ' kf-words' : ''}`
// An item with a background and palette of its own was drawn for one set of colours. It keeps
// them under every theme, or its texts could end up in the colour of what is behind them.
const PINNED = PREVIEW_BASE.match(/:root \{([^}]*)\}/)![1].trim() + '\n  --on-accent: #120d21;'
export const ownPalette = (item: LibraryItem) => !item.themed && /(^|[\s},])(body|html|:root)[^{}]*\{[^}]*background/.test(item.css)
// Some templates are narrower than a wide window. The background of a page still fills it.
function wideBackground(css: string, item: LibraryItem) {
  const rules = /:scope \{[^}]*\}/g
  if (item.kind !== 'template' || !css.match(rules)?.some((rule: string) => rule.includes('max-width'))) return [css, '']
  let background = ''
  const rest = css.replace(rules, (rule: string) => rule.replace(/\n\s*background: ([^;]*);/, (_: string, value: string) => {
    background = value
    return '\n  background: none;'
  }))
  return [rest, background && `\n/* The page is narrower than a wide window, and its background fills the window. */\nbody:has(.kf-${item.id}) {\n  background: ${background};\n}\n`]
}
// Text on the accent colour changes together with it. Text on a colour of the design's own does not.
export const accentText = (css: string) =>
  css.replace(/\{[^{}]*\}/g, (rule: string) => {
    if (/background: var\(--accent\)( !important)?;/.test(rule)) return rule.replace(/([\s{])color: #(120d21|161325);/, '$1color: var(--on-accent);')
    if (/background: (#([0-9a-f]{3}|[0-9a-f]{6})\b|(rgb|hsl|oklch)\([^/;]*;)/.test(rule) && !/[\s{]color:/.test(rule)) return rule.replace(/\{/, '{\n  --on-accent: #120d21;\n')
    return rule
  })
export function itemCss(item: LibraryItem, shaped = false) {
  const [scoped, background] = wideBackground(keyframes(selectors(item.css), item.id), item)
  const css = (ownPalette(item) ? `:scope {\n  ${PINNED}${shaped ? '\n  --roundness: initial;\n  --theme-font: initial;' : ''}\n}\n` : '') + accentText(shaped && !ownPalette(item) ? shapeable(scoped) : scoped)
  return `/* ${item.name.replaceAll('*/', '')}, from the KhoaForge library */\n@scope (.kf-${item.id}) {\n${indent(item.kind === 'component' ? units(css) : css)}\n}\n${background}`
}

// The few utility classes that the library markup uses.
export const UTILITIES = {
  relative: 'position: relative;', flex: 'display: flex;', grid: 'display: grid;', hidden: 'display: none;',
  'flex-wrap': 'flex-wrap: wrap;', 'items-center': 'align-items: center;', 'justify-between': 'justify-content: space-between;',
  'justify-center': 'justify-content: center;', 'gap-3': 'gap: 12px;', 'overflow-hidden': 'overflow: hidden;',
  border: 'border-style: solid;\n  border-width: 1px;', italic: 'font-style: italic;',
  transition: 'transition-property: color, background-color, border-color, box-shadow, transform, translate, scale, rotate, opacity, filter;\n  transition-duration: 0.15s;',
}
export const classesOf = (item: LibraryItem) => new Set([...item.html.matchAll(/\sclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)))
const FONT = /'Be Vietnam Pro',\s*-apple-system,[^;]*(?=;)/g
// Leaves corners and the default font to the theme. Circles and pills stay what they are.
export const shapeable = (css: string) =>
  css
    .replace(/(border(?:-\w+-\w+)?-radius:)([^;}]*)/g, (_, property: string, value: string) => property + value.replace(/(?<![\w.-])(\d*\.?\d+)px/g, (all: string, n: string) => (+n && +n < 99 ? `calc(${n}px * var(--roundness, 1))` : all)))
    .replace(FONT, (font) => `var(--theme-font, ${font.replace(/\s+/g, ' ')})`)
const BASE = units(selectors(
  PREVIEW_BASE
    // Colours come from themes.css, and page scrolling belongs to the project.
    .replace(/:root\[data-lock-gutter\][^}]*\}\s*/, '')
    .replace(/:root(\[data-theme='light'\])? \{[^}]*\}\s*/g, '')
    .replaceAll('#120d21', 'var(--on-accent)'),
)).replace('min-height: var(--view-height, 100vh)', 'min-height: var(--item-height, var(--view-height, 100vh))')
// `blocks` are the items that share a page with others.
export function baseCss(items: LibraryItem[], { shaped = false, blocks = [], lang = '', utilities: every = false }: { shaped?: boolean; blocks?: LibraryItem[]; lang?: string; utilities?: boolean } = {}) {
  const used = new Set(items.flatMap((item: LibraryItem) => [...classesOf(item)]))
  const utilities = Object.entries(UTILITIES).filter(([name]) => every || used.has(name)).map(([name, css]) => `.${name} {\n  ${css}\n}`)
  return `/* Defaults that every library item is designed on. They stop at the edge of the item. */
@scope (.kf) {
${indent([':scope {\n  isolation: isolate;\n}', ...utilities, shaped ? shapeable(BASE) : BASE].join('\n'))}
}
${every || items.some((i: LibraryItem) => i.kind === 'component') ? `
/* Fixed parts and full-width units of a component stay inside its own box. */
.kf-component {
  position: relative;
  contain: layout;
  container-type: inline-size;
  width: 100%;
}
` : ''}${blocks.length ? `
/* A page made of components. Each one is as high as its content. */
.page-blocks {
  --view-height: 36rem;
  --item-height: 0px;

  overflow-x: clip;
}
/* What opens in a component covers the next one. */
.page-blocks .kf-component:is(:hover, :focus-within) {
  z-index: 1;
}
${blocks.filter((i) => i.category === 'Background').map((i) => `/* Drawn behind its content, so it needs a height of its own. */\n.page-blocks .kf-${i.id} {\n  --item-height: var(--view-height);\n}\n`).join('')}` : ''}${items.some((i) => i.words) && lang ? `
/* Until the script has put in the other language. */
html:not([lang='${lang}']) .kf-words:not([data-language]) {
  visibility: hidden;
}
` : ''}${items.some((i) => /\srole="link"/.test(i.html)) ? `
/* Parts that lead to a page. */
.kf [data-to] {
  cursor: pointer;
}
` : ''}`
}
export const planBase = ({ items, shaped, pages, lang }: Pick<Plan, 'items' | 'shaped' | 'pages' | 'lang'>) => baseCss(items, { shaped, lang, blocks: [...new Set(pages.flatMap((page) => page.blocks))] })

// ----- Behaviour -----
const PROVIDED = ['document', 'view', 'addEventListener', 'removeEventListener', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'siteText']
export function itemJs(item: LibraryItem, { classic = false } = {}) {
  let code = item.js.replace(/^on(?=[a-z]+ = )/gm, 'view.on')
  if (item.kind === 'component')
    code = code.replace(/(?<![.\w$])innerWidth\b/g, 'document.body.clientWidth').replace(/(?<![.\w$])innerHeight\b/g, 'document.body.clientHeight')
  const used = PROVIDED.filter((name) => new RegExp(`(?<![.\\w$-])${name}\\b`).test(code))
  // The code keeps its own indentation, because some of its strings span several lines.
  const run = `createPage(element, (${used.length ? `{ ${used.join(', ')} }` : ''}) => {\n${code}\n}${item.words ? `, ${classic ? JSON.stringify(item.words) : 'words'}` : ''});\n`
  return classic
    ? `KhoaForge['${item.id}'] = (element) => ${run}`
    : `import { createPage } from '../../library/page.js';\n\n${item.words ? `// The same texts in the other language, by their place in the markup or in the script.\nconst words = ${JSON.stringify(item.words, null, 2)};\n\n` : ''}// Starts the behaviour and returns a function that stops it.\nexport const mount = (element) => ${run}`
}

export const pageJs = ({ classic = false, lingual = false } = {}) => `${classic ? '// The library items register themselves here.\nconst KhoaForge = {};\n\n' : ''}/**
 * Runs the script of a library item as if its element were a whole page: document.querySelector
 * searches only inside the element, and document.body is the element. Every timer and listener
 * ends with the returned function, or when the element has left the page.
 *
 * @param {any} root
 * @param {(page: any) => void} run
${lingual ? ' * @param {Record<string, Record<string, string>>} [words]\n' : ''} * @returns {() => void}
 */
${classic ? '' : 'export '}function createPage(root, run${lingual ? ', words' : ''}) {
  // Without a layout engine, for example in a unit test, the markup alone is enough.
  if (!('IntersectionObserver' in globalThis)) return () => {};

  const initial = { html: root.innerHTML, class: root.className, style: root.getAttribute('style') };
  const controller = new AbortController();
  const { signal } = controller;
  const timers = new Set();
  const handlers = new Map();
  let started = false;
${lingual ? `  // The texts in the language of the visitor, unless the markup already holds them.
  const texts = words?.[document.documentElement.lang];
  if (texts) translate(root, texts);
` : ''}
  function stop() {
    if (signal.aborted) return;
    controller.abort();
    observer.disconnect();
    timers.forEach((id) => clearInterval(id));
    if (!started${lingual ? ' && !texts' : ''}) return;
    // Back to the original markup, so that the item can start again.
    root.innerHTML = initial.html;
    root.className = initial.class;
    if (initial.style === null) root.removeAttribute('style');
    else root.setAttribute('style', initial.style);
${lingual ? "    delete root.dataset.language;\n" : ''}  }
  const alive = () => {
    if (!root.isConnected) stop();
    return !signal.aborted;
  };

  // Several items can share a page, so one must not react to what happens in another.
  function concerns({ type, target }) {
    const inside = target instanceof Node && root.contains(target);
    if (type.startsWith('key')) return inside || target === document.body;
    return inside || !/^(contextmenu|input|change|submit|copy|paste)$/.test(type);
  }
  function listen(target, type, listener, options) {
    const run = (event) => {
      if (alive() && (target === window || concerns(event))) listener.call(target, event);
    };
    target.addEventListener(type, run, { ...(typeof options === 'object' ? options : { capture: !!options }), signal });
    return () => target.removeEventListener(type, run, options);
  }
  function assign(target, name, listener) {
    const key = (target === window ? 'window.' : 'document.') + name;
    handlers.get(key)?.();
    handlers.set(key, listener ? listen(target, name.slice(2), listener) : null);
  }
  const inRoot = (selector) => selector.replace(/^(?:html|body)(?![\\w-])/, ':scope');
  const own = {
    body: root,
    documentElement: root,
    head: root,
    querySelector: (selector) => (/^(?:html|body)$/.test(selector) ? root : root.querySelector(inRoot(selector))),
    querySelectorAll: (selector) => root.querySelectorAll(inRoot(selector)),
    getElementById: (id) => root.querySelector('#' + CSS.escape(id)),
    addEventListener: (type, listener, options) => void listen(document, type, listener, options),
  };
  const page = {
    document: new Proxy(document, {
      get(target, key) {
        if (Object.hasOwn(own, key)) return own[key];
        const value = Reflect.get(target, key, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, key, value) {
        if (String(key).startsWith('on')) assign(target, key, value);
        else Reflect.set(target, key, value, target);
        return true;
      },
    }),
    view: new Proxy({}, {
      set(_, key, value) {
        assign(window, key, value);
        return true;
      },
    }),
    addEventListener: (type, listener, options) => void listen(window, type, listener, options),
    removeEventListener: () => {},
    setTimeout(callback, delay, ...values) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (alive()) callback(...values);
      }, delay);
      timers.add(id);
      return id;
    },
    setInterval(callback, delay, ...values) {
      const id = setInterval(() => alive() && callback(...values), delay);
      timers.add(id);
      return id;
    },
    requestAnimationFrame: (callback) => requestAnimationFrame((time) => alive() && callback(time)),
${lingual ? '    siteText: (key, text) => texts?.[key] ?? text,\n' : ''}  };

  function start() {
    started = true;
    run(page);
  }
  // A component waits until it is near the screen, so a long page stays fast.
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    },
    { rootMargin: '200px' },
  );
  if (root.classList.contains('kf-component')) observer.observe(root);
  else start();
  return stop;
}
${lingual ? `
// A number is the place of a text in the markup, and p with a number a placeholder.
function translate(root, texts) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
  const elements = root.querySelectorAll('*');
  for (const [key, text] of Object.entries(texts)) {
    if (key[0] === 'p') elements[key.slice(1)].placeholder = text;
    else if (nodes[key]) nodes[key].nodeValue = nodes[key].nodeValue.replace(nodes[key].nodeValue.trim(), () => text);
  }
  root.dataset.language = document.documentElement.lang;
}
` : ''}`
