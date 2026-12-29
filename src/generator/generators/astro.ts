import type { LibraryItem, Plan } from '../types.ts'
import { templateHtml } from '../core/markup.ts'
import { t } from '../core/text.ts'
import { badgeFile } from './badge.ts'
import { iconFiles } from './icons.ts'
import { blockImports, itemFiles, itemPath, navigationFile, pagePath, showcase, structureOf, TAGS, viewFiles } from './library.ts'
import { commonFiles, dockerStatic, FAVICON, packageJson, playwright, projectModule, themeConfig, themeScript } from './node.ts'
import { itemDir, writeStyles } from './styles.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, x, T, multi, menu, components, icons, badges } = plan
  plan.prettier = { plugins: ['prettier-plugin-astro'] }
  packageJson(plan, { dev: 'astro dev', build: 'astro build', preview: 'astro preview', ...(ts && { typecheck: 'astro check' }) })
  add('astro.config.mjs', t`
import { defineConfig } from 'astro/config';
${has('tailwind') && "import tailwindcss from '@tailwindcss/vite';"}

export default defineConfig({
  // Library markup relies on the white space between inline elements.
  compressHTML: false,
  ${has('tailwind') && 'vite: { plugins: [tailwindcss()] },'}
});
`)
  if (ts) add('tsconfig.json', t`
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": { "allowJs": true, "checkJs": false },
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
`)
  add('public/favicon.svg', FAVICON)
  writeStyles(plan, 'src/style.css')
  projectModule(plan)
  iconFiles(plan)
  badgeFile(plan)
  itemFiles(plan, (item: LibraryItem, dir: string, cls: string) =>
    add(`${dir}/${item.component}.astro`, `---
import '../../library/base.css';
import './${item.id}.css';
---

<div class="${cls}">
${templateHtml(item.html, 2)}
</div>
${item.js ? `
<script>
  import { mount } from './${item.id}.behavior.js';

  document.querySelectorAll('.kf-${item.id}').forEach((element) => mount(element));
</script>
` : ''}`))
  if (multi) {
    add(`src/themes/theme-config.${x}`, themeConfig(plan))
    add('src/components/ui/ThemeSwitcher.astro', t`
---
import { defaultTheme, themes } from '../../themes/theme-config';
---

<label class="app theme-switcher">
  Theme
  <select class="input select" data-theme-select>
    {themes.map(({ id, name }) => <option value={id} selected={id === defaultTheme}>{name}</option>)}
  </select>
</label>

<script>
  import { isTheme, storageKey } from '../../themes/theme-config';

  const root = document.documentElement;
  document.querySelectorAll${T('<HTMLSelectElement>')}('[data-theme-select]').forEach((select) => {
    // The inline script in the document head has already applied the saved theme.
    select.value = root.dataset.theme ?? select.value;
    select.addEventListener('change', () => {
      if (!isTheme(select.value)) return;
      root.dataset.theme = select.value;
      try {
        localStorage.setItem(storageKey, select.value);
      } catch {
        // Storage can be blocked. The theme still applies to this visit.
      }
    });
  });
</script>
`)
  }
  navigationFile(plan)
  if (menu)
    add('src/components/ui/SiteNav.astro', t`
---
import { pages } from '../../config/navigation';

// Depending on the host, an address ends with a slash.
const current = Astro.url.pathname.replace(/(.)\/$/, '$1');
---

<nav class="app site-nav" aria-label="Pages">
  <ul>
    {pages.map(({ path, name }) => <li><a href={path} aria-current={path === current ? 'page' : undefined}>{name}</a></li>)}
  </ul>
</nav>
`)
  viewFiles(plan, '.astro', (page, tags) => t`
---
${blockImports(page, (c) => `import ${c.component} from '${itemPath(c, '../', '.astro')}';`)}
---

<main class="page-blocks">
  ${tags}
</main>
`)
  add('src/layouts/Layout.astro', t`
---
import '../style.css';
${menu && "import SiteNav from '../components/ui/SiteNav.astro';"}
${multi && "import ThemeSwitcher from '../components/ui/ThemeSwitcher.astro';"}
${menu && "import { pageTitle } from '../config/navigation';"}
import { project } from '../config/project';
${multi && `\n// Applies the saved theme before the first paint.\nconst themeScript = \`${themeScript(plan)}\`;`}
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content={project.description} />
    <title>{${menu ? 'pageTitle(Astro.url.pathname)' : 'project.name'}}</title>
    ${multi && '<script is:inline set:html={themeScript} />'}
  </head>
  <body>
    <slot />
    ${menu && '<SiteNav />'}
    ${multi && '<ThemeSwitcher />'}
  </body>
</html>
`)
  const page = (path: string, imports: (string | false)[], body: string) => add(`src/pages/${path}.astro`, `---\n${imports.filter(Boolean).join('\n')}\n---\n\n<Layout>\n${body.replace(/^(?=.)/gm, '  ')}\n</Layout>\n`)
  const layout = "import Layout from '../layouts/Layout.astro';"
  for (const p of plan.pages) page(p.path || 'index', [layout, `import ${p.view} from '${pagePath(p, '../', '.astro')}';`], `<${p.view} />`)
  if (plan.showcase)
    page('library', [
      badges.length > 0 && "import Badge from '../components/ui/Badge.astro';",
      icons.length > 0 && "import Icon from '../components/ui/Icon.astro';",
      ...components.map((c) => `import ${c.component} from '${itemPath(c, '../', '.astro')}';`),
      layout,
    ], showcase(plan, { ...TAGS, home: '<a href="/">Back to the page</a>' }))
  if (has('eslint'))
    add('eslint.config.js', t`
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // Library scripts are kept as they were designed.
  globalIgnores(['dist', '.astro', 'src/{templates,components}/*/*.js', 'src/library/page.js'${has('playwright') && ", 'playwright-report', 'test-results'"}]),
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
]);
`)
  playwright(plan, 4321)
  dockerStatic(plan, 'dist')
  plan.paths = { item: itemDir(plan.items[0]), register: `its entry to \`src/themes/theme-config.${x}\`` }
  commonFiles(plan, { port: 4321, ignore: ['/.astro/'], structure: structureOf(plan, [['src/pages', 'one file for each address'], ['src/layouts/Layout.astro', 'the document around every page']]) })
}
