// Library items, the library page and the theme files, as far as frameworks share them.
import type { LibraryItem, Plan, PlanBadge, PlanPage, StructureEntry } from '../types.ts'
import type { IconRecord } from '../../lib/types.ts'
import { deployFiles, needsSite, pictureFile, siteJs, aboutOf } from './site.ts'
import { htmlLogo } from './logos.ts'
import { planBase, itemClass, itemCss, itemJs, pageJs } from '../core/library.ts'
import { entities } from '../core/markup.ts'
import { jsString, present, t } from '../core/text.ts'
import { themeConfig } from './node.ts'
import { itemDir, styleFiles } from './styles.ts'

// Style sheet and script of every item. `component` adds the file that holds the markup.
export function itemFiles(plan: Plan, component: (item: LibraryItem, dir: string, cls: string) => void) {
  const { add, items } = plan
  add('src/library/base.css', planBase(plan))
  if (items.some((item) => item.js)) add('src/library/page.js', pageJs(plan))
  if (needsSite(plan)) add('src/library/site.js', siteJs(plan))
  for (const item of items) {
    const dir = itemDir(item)
    add(`${dir}/${item.id}.css`, itemCss(item, plan.shaped))
    if (item.js) add(`${dir}/${item.id}.behavior.js`, itemJs(item))
    itemPictures(plan, item, dir)
    component(item, dir, itemClass(item))
  }
}
// The pictures of an item lie next to its style sheet.
export function itemPictures({ add, config }: Plan, item: LibraryItem, dir: string) {
  for (const id of item.pictures ?? []) {
    const { path, content } = pictureFile(config, id)
    add(`${dir}/${path}`, content, { binary: true })
  }
}
// The same files below the web root of a project without a bundler. Returns the style sheets in order.
export function webFiles(plan: Plan, root: string) {
  const { add, items } = plan
  const sheets = styleFiles(plan).map(([path, css]) => ['css/' + path.split('/').pop(), css])
  sheets.push(['library/base.css', planBase(plan)])
  add(`${root}library/page.js`, pageJs(plan))
  const framed = plan.config.framework === 'flutter-web'
  if (framed ? plan.linked : needsSite(plan)) add(`${root}library/site.js`, siteJs(plan, { framed }))
  for (const item of items) {
    const path = `${itemDir(item).slice(4)}/${item.id}`
    sheets.push([path + '.css', itemCss(item, plan.shaped)])
    if (item.js) add(`${root}${path}.js`, itemJs(item))
    itemPictures(plan, item, root + itemDir(item).slice(4))
  }
  for (const [path, css] of sheets) add(root + path, css)
  return sheets.map(([path]) => path)
}
export const itemPath = (item: LibraryItem, up: string, extension: string) => `${up}${itemDir(item).slice(4)}/${item.component}${extension}`

// ----- Pages -----
export const composed = (plan: Plan) => plan.pages.filter((page) => !page.template)
// Where the component of a page is.
export const pagePath = (page: PlanPage, up: string, extension: string) => (page.template ? itemPath(page.template, up, extension) : `${up}views/${page.view}${extension}`)
// One import for each view, although two pages may show the same template.
export const pageViews = ({ pages }: Plan) => [...new Map(pages.map((page) => [page.view, page])).values()].sort((a, b) => (a.view < b.view ? -1 : 1))
export const titleOf = ({ config }: Plan, page: PlanPage) => (page.path ? `${page.name} · ${config.name}` : config.name)
// Something that is certain to be on a page, for tests.
export const markOf = (page: PlanPage) => 'kf-' + (page.template ?? page.blocks[0]).id
// Writes the view of every page that is made of components.
export function viewFiles(plan: Plan, extension: string, write: (page: PlanPage, tags: string) => string, tag = TAGS.item) {
  for (const page of composed(plan)) plan.add(`src/views/${page.view}${extension}`, write(page, page.blocks.map(tag).join('\n')))
}
export const blockImports = (page: PlanPage, line: (item: LibraryItem) => string) => page.blocks.map(line).sort().join('\n')
// The pages as data. The menu and the titles read it, so a name is written once.
export function navigationFile(plan: Plan, { titles = true } = {}) {
  deployFiles(plan)
  if (!plan.menu) return
  plan.add(`src/config/navigation.${plan.x}`, `${titles ? "import { project } from './project';\n\n" : ''}// The menu shows these pages in this order.
export const pages = [
${plan.pages.map((page) => `  {
    path: '/${page.path}',
    name: ${jsString(page.name)},${plan.lingual ? `
    names: { ${page.names.map(([lang, name]) => `${lang}: ${jsString(name)}`).join(', ')} },` : ''}
    description: ${jsString(aboutOf(plan, page))},
  },`).join('\n')}
];
${titles ? `
// Some hosts add a slash at the end.
const find = (address${plan.T(': string')}) => pages.find(({ path }) => path === address.replace(/(.)\\/$/, '$1'));

export function pageTitle(address${plan.T(': string')}) {
  const page = find(address);
  return page && page.path !== '/' ? \`\${page.name} · \${project.name}\` : project.name;
}
export const pageDescription = (address${plan.T(': string')}) => find(address)?.description ?? project.description;
` : ''}`)
}

export const LEAD = 'The components, icons and badges selected for this project.'
// The body of the library page. Every dialect only differs in how it writes a class, an icon, a
// badge and a component.
// How a framework writes each kind of entry.
interface Parts {
  cls?: string
  icon: (icon: IconRecord) => string
  badge: (badge: PlanBadge) => string
  item: (item: LibraryItem) => string
  home: string
}
export function showcase({ icons, badges, logos, components }: Plan, { cls = 'class', icon, badge, item, home }: Parts) {
  return t`
<main ${cls}="app wrap">
  <h1>Library</h1>
  <p ${cls}="lead">${LEAD}</p>
  ${home}
  ${components.length > 0 && `<section>\n  <h2>Components</h2>\n${components.map((c: LibraryItem) => `  <article ${cls}="sample">\n    <h3>${entities(c.name)}</h3>\n    <div ${cls}="stage">\n      ${item(c)}\n    </div>\n  </article>`).join('\n')}\n</section>`}
  ${icons.length > 0 && `<section>\n  <h2>Icons</h2>\n  <ul ${cls}="icon-grid">\n${icons.map((i: IconRecord) => `    <li>\n      ${icon(i)}\n      ${i.name}\n    </li>`).join('\n')}\n  </ul>\n</section>`}
  ${badges.length > 0 && `<section>\n  <h2>Badges</h2>\n  <div ${cls}="badge-row">\n${badges.map((b: PlanBadge) => '    ' + badge(b)).join('\n')}\n  </div>\n</section>`}
  ${logos.length > 0 && `<section>\n  <h2>Logos</h2>\n  <ul ${cls}="logo-grid">\n${logos.map((l) => `    <li>\n      ${htmlLogo(l, cls)}\n      <span>${entities(l.name)}</span>\n    </li>`).join('\n')}\n  </ul>\n</section>`}
</main>
`.trimEnd()
}
// <Icon name="home" /> and friends, shared by JSX, Vue, Svelte and Astro.
export const TAGS = {
  icon: (i: IconRecord) => `<Icon name="${i.name}" />`,
  badge: (b: PlanBadge) => `<Badge variant="${b.id}">${entities(b.text)}</Badge>`,
  item: (c: LibraryItem) => `<${c.component} />`,
}

export function themeFiles(plan: Plan) {
  if (!plan.multi) return
  const { T, x, add } = plan
  add(`src/themes/theme-config.${x}`, themeConfig(plan))
  add(`src/themes/theme-store.${x}`, t`
import { defaultTheme, isTheme, storageKey${plan.ts && ', type ThemeId'} } from './theme-config';

const listeners = new Set${T('<() => void>')}();

// The attribute on <html> is the single source of truth. The inline script in the document head
// sets it before the first paint.
export function readTheme()${T(': ThemeId')} {
  const { theme } = document.documentElement.dataset;
  return isTheme(theme) ? theme : defaultTheme;
}

export function setTheme(theme${T(': ThemeId')}) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // Storage can be blocked. The theme still applies to this visit.
  }
  listeners.forEach((listener) => listener());
}

export function subscribe(listener${T(': () => void')}) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
`)
}

export const structureOf = (plan: Plan, entry: StructureEntry[]) => {
  const { multi, badges, icons, logos, templates, items, menu, x } = plan
  return present<StructureEntry>([
    ...entry,
    menu && [`src/config/navigation.${x}`, 'the pages in the menu'],
    ...templates.map((template): StructureEntry => [`src/templates/${template.id}`, `the ${template.name} template: markup, styles and script`]),
    items.length > templates.length && ['src/components', 'one folder for each component'],
    (composed(plan).length || plan.showcase) && ['src/views', 'the pages that are made of components'],
    ['src/library', 'the defaults and the small runtime that library items share'],
    ['src/themes', multi ? 'colours, the selected themes and the code that switches them' : 'sizes and colours'],
    needsSite(plan) && ['src/library/site.js', [plan.linked && 'links inside items', plan.lingual && 'the language button'].filter(Boolean).join(' and ')],
    (multi || menu || badges.length || icons.length || logos.length) && ['src/components/ui', [menu && 'menu', badges.length && 'badge', multi && 'theme switcher', icons.length && 'icons', logos.length && 'logos'].filter(Boolean).join(', ')],
    plan.examples && ['src/examples', 'samples of the selected packages'],
  ])
}
