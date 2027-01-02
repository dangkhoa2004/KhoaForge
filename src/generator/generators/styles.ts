// CSS shared by every framework and by the live preview.
import type { CustomTheme, LibraryItem, Plan, Theme } from '../types.ts'
import { customTheme, FONTS, TOKENS } from '../catalog/themes.ts'
import { t } from '../core/text.ts'

const rounded = (size: string, shaped: boolean) => (shaped ? `calc(${size} * var(--roundness, 1))` : size)
const SANS = "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
export const tokensCss = ({ config, icons, shaped }: Pick<Plan, 'config' | 'icons' | 'shaped'>) => t`
/* Sizes and type. Colours live in themes.css. */
:root {
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2.5rem;
  --radius-sm: ${rounded('0.5rem', shaped)};
  --radius: ${rounded('0.875rem', shaped)};
  --font-body: ${shaped ? `var(--theme-font, ${SANS})` : SANS};
  ${icons.length > 0 && `--icon-size: ${config.iconSize}px;
--icon-stroke: ${config.iconStroke};
--icon-color: ${/^(#|currentColor)/.test(config.iconColor) ? config.iconColor : `var(--${config.iconColor})`};`}
}
`

// The parts of an own theme that are no colours. The others leave them as designed.
const shape = ({ radius = 1, font = 'sans' }: Theme) => (radius === 1 ? '' : `  --roundness: ${radius};\n`) + (FONTS[font] && `  --theme-font: ${FONTS[font]};\n`)
export const block = (theme: Theme, selector: string) =>
  `${selector} {\n  color-scheme: ${theme.scheme};\n${TOKENS.map((k) => `  --${k}: ${theme.colors[k]};`).join('\n')}\n${shape(theme)}}\n`
// For previews, where a message can replace them.
export const ownThemesCss = (own: CustomTheme[]) => own.map((theme) => block(customTheme(theme), `[data-theme='${theme.id}']`)).join('\n')
export const themesCss = ({ themes = [], defaultTheme, multi }: { themes?: Theme[]; defaultTheme: Theme; multi?: boolean }) =>
  multi
    ? [defaultTheme, ...themes.filter((x) => x !== defaultTheme)]
        .map((theme, i) => block(theme, (i ? '' : ':root,\n') + `[data-theme='${theme.id}']`))
        .join('\n')
    : block(defaultTheme, ':root')

export const badgesCss = () => t`
.badge {
  --tone: var(--muted);
  --on-tone: var(--canvas);
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  width: fit-content;
  padding: 0.2em 0.65em;
  border: 1px solid transparent;
  border-radius: 0.4em;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}
.badge .icon {
  width: 1.1em;
  height: 1.1em;
  color: inherit;
}

.badge-tone-success {
  --tone: var(--success);
}
.badge-tone-warning {
  --tone: var(--warning);
}
.badge-tone-error {
  --tone: var(--error);
}
.badge-tone-info {
  --tone: var(--info);
}
.badge-tone-accent {
  --tone: var(--accent);
}
.badge-tone-text {
  --tone: var(--text);
}

.badge-soft {
  background: color-mix(in srgb, var(--tone) 10%, var(--canvas));
  color: var(--tone);
}
.badge-solid {
  background: var(--tone);
  color: var(--on-tone);
}
.badge-outline,
.badge-dot {
  border-color: var(--tone);
  background: var(--canvas);
  color: var(--tone);
}
.badge-dot {
  border-color: var(--line);
}
.badge-dot::before {
  content: '';
  width: 0.5em;
  height: 0.5em;
  border-radius: 50%;
  background: currentColor;
}

.badge-sm {
  font-size: 0.75rem;
}
.badge-lg {
  font-size: 1rem;
}
.badge-pill {
  border-radius: 999px;
}
.badge-square {
  border-radius: 0;
}
`

// The project's own pages. Scoped, so that nothing leaks into the library items and back.
const appRules = ({ badges, logos, multi, menu, showcase, examples, lingual }: Plan) => t`
* {
  box-sizing: border-box;
}
:scope {
  color: var(--text);
  font-family: var(--font-body);
  line-height: 1.6;
  accent-color: var(--accent);
}
${(showcase || examples) && `h1,
h2,
h3 {
  margin: 0 0 var(--space-4);
  line-height: 1.2;
  text-wrap: balance;
}
h1 {
  font-size: clamp(2rem, 5vw, 3rem);
  letter-spacing: -0.025em;
}
h2 {
  font-size: 1.375rem;
}
h3 {
  margin-bottom: var(--space-2);
  font-size: 1rem;
}
p {
  margin: 0 0 var(--space-4);
}
a {
  color: inherit;
  text-underline-offset: 0.2em;
}
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.wrap {
  width: min(100% - 2.5rem, 70rem);
  margin-inline: auto;
  padding-block: var(--space-8);
}
.lead {
  max-width: 60ch;
  color: var(--muted);
}`}
${showcase && `.wrap > section {
  margin-top: var(--space-8);
}
/* Library items treat this height as the height of the screen. */
.sample {
  --view-height: 30rem;

  margin-bottom: var(--space-6);
}
.stage {
  overflow-x: clip;
  border: 1px solid var(--line);
  border-radius: var(--radius);
}
.icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: var(--space-6) var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--muted);
  font-size: 0.8125rem;
  text-align: center;
}
.icon-grid li {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  color: var(--text);
}`}
${badges.length > 0 && `.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}`}
${logos.length > 0 && `.logo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.8125rem;
  text-align: center;
}
.logo-grid li {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  color: var(--text);
}
.logo-img {
  max-width: 100%;
  height: 2.5rem;
  object-fit: contain;
}`}
${examples && EXAMPLES_CSS}
${menu && MENU_CSS(multi || lingual)}
${multi && `:scope.theme-switcher {
  position: fixed;
  z-index: 50;
  right: var(--space-4);
  bottom: var(--space-4);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-1) var(--space-1) var(--space-3);
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--card);
  font-size: 0.875rem;
}
.theme-switcher .select {
  width: auto;
  min-height: 2.25rem;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: 999px;
}`}
${lingual && `:scope.language-switcher {
  position: fixed;
  z-index: 50;
  right: var(--space-4);
  bottom: calc(var(--space-4)${multi ? ' + 3.5rem' : ''});
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--card);
  font-size: 0.875rem;
  cursor: pointer;
}
:scope.language-switcher:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}${multi ? `
/* Opposite the theme switcher. */
@media (width < 48rem) {
  :scope.language-switcher {
    right: auto;
    bottom: var(--space-4);
    left: var(--space-4);
  }
}` : ''}`}
`
export const appCss = (plan: Plan) => `body {
  margin: 0;
  background: var(--canvas);
}

@scope (.app) to (.kf) {
${appRules(plan).trimEnd().replace(/^(?=.)/gm, '  ')}
}
${plan.icons.length ? `
.icon {
  flex: none;
  width: var(--icon-size);
  height: var(--icon-size);
  color: var(--icon-color);
  stroke-width: var(--icon-stroke);
}
` : ''}${plan.lingual ? `
/* Names that are written in every language show the one of the page. */
${plan.config.siteLanguages.map((lang) => `html:not([lang='${lang}']) .app span[lang='${lang}']`).join(',\n')} {
  display: none;
}
` : ''}`

export const styleFiles = (plan: Plan) => [
  ['themes/tokens.css', tokensCss(plan)],
  ['themes/themes.css', themesCss(plan)],
  ['styles/app.css', appCss(plan)],
  ...(plan.badges.length ? [['components/ui/badge.css', badgesCss()]] : []),
]
const CONTROLS = `.card {
  padding: var(--space-6);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
}
.stack,
label {
  display: grid;
  gap: var(--space-2);
}
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: var(--on-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.button.secondary {
  border-color: var(--line);
  background: var(--soft);
  color: var(--text);
}
.input {
  width: 100%;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--muted);
  border-radius: var(--radius-sm);
  background: var(--canvas);
  color: var(--text);
  font: inherit;
}
`
const EXAMPLES_CSS = `${CONTROLS}.examples {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: var(--space-6);
  padding-block: var(--space-8);
}
.counter {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
.counter output {
  min-width: 2rem;
  font-size: 1.5rem;
  text-align: center;
}
.error {
  margin: 0;
  color: var(--error);
}
.overlay {
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 45%);
}
.dialog {
  position: fixed;
  top: 50%;
  left: 50%;
  width: min(28rem, calc(100% - 2rem));
  transform: translate(-50%, -50%);
}
`

// A floating bar, because many templates have a header or a full-screen background of their own.
const MENU_CSS = (multi: boolean) => `:scope.site-nav {
  position: fixed;
  z-index: 49;
  bottom: var(--space-4);
  left: var(--space-4);
  max-width: calc(100vw - 2 * var(--space-4));
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--card);
  font-size: 0.875rem;
  scrollbar-width: none;
}
:scope.site-nav ul {
  display: flex;
  gap: 2px;
  margin: 0;
  padding: var(--space-1);
  list-style: none;
}
:scope.site-nav a {
  display: grid;
  place-items: center;
  min-height: 2.25rem;
  padding: 0 var(--space-3);
  border-radius: 999px;
  color: var(--muted);
  text-decoration: none;
  white-space: nowrap;
}
:scope.site-nav a:hover {
  color: var(--text);
}
:scope.site-nav a:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
:scope.site-nav a[aria-current='page'] {
  background: var(--soft);
  color: var(--text);
}${multi ? `
/* Above the theme switcher, where both do not fit next to each other. */
@media (width < 48rem) {
  :scope.site-nav {
    bottom: calc(var(--space-4) + 3.5rem);
  }
}` : ''}`

// The entry style sheet of the npm projects.
export function writeStyles(plan: Plan, entry: string, up = './') {
  const files = styleFiles(plan)
  for (const [path, css] of files) plan.add('src/' + path, css)
  plan.add(entry, t`
${plan.has('tailwind') && `/* Tailwind without its reset, which would change the look of the library items. */
@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/utilities.css' layer(utilities);`}
${files.map(([path]) => `@import '${up}${path}';`).join('\n')}

${plan.has('tailwind') && `/* Library items bring their own styles. */
${plan.items.map((item) => `@source not '${up}${itemDir(item).slice(4)}';`).join('\n')}

/* Makes the theme colours available as utilities, for example bg-card or text-muted. */
@theme inline {
${TOKENS.map((k) => `  --color-${k}: var(--${k});`).join('\n')}
}`}
`)
}
export const itemDir = (item: LibraryItem) => `src/${item.kind === 'template' ? 'templates' : 'components'}/${item.id}`
