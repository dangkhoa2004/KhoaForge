import type { Plan } from '../types.ts'
import { entities } from '../core/markup.ts'
import { t } from '../core/text.ts'
import { pagePath, structureOf } from './library.ts'
import { commonFiles, dockerStatic, early, hasExamples, packageJson, playwright, themeScript } from './node.ts'
import { aboutOf, iconLink, metaTags, needsSite, publicFiles } from './site.ts'
import { writeStyles } from './styles.ts'
import { svelteFiles, WARNINGS } from './svelte.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, x, multi, menu } = plan
  const lang = ts ? ' lang="ts"' : ''
  plan.examples = hasExamples(plan)
  plan.prettier = { plugins: ['prettier-plugin-svelte'] }
  packageJson(plan, {
    dev: 'vite dev', build: 'vite build', preview: 'vite preview', prepare: 'svelte-kit sync',
    ...(ts && { typecheck: 'svelte-kit sync && svelte-check --tsconfig ./tsconfig.json' }),
  })
  add(`vite.config.${x}`, t`
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
${has('tailwind') && "import tailwindcss from '@tailwindcss/vite';"}
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    ${has('tailwind') && 'tailwindcss(),'}
    sveltekit({
      // Every page is written as a file. Use another adapter once a page needs a server.
      adapter: adapter(),
      ${has('github-pages') && "// The workflow for GitHub Pages sets the folder that the site is served from.\npaths: { base: (process.env.BASE_PATH ?? '')" + (ts ? ' as `/${string}`' : '') + ' },'}
      compilerOptions: {
        ${WARNINGS}
      },
      // Library items hold sample links such as #work, which lead nowhere until you change them.
      prerender: { handleMissingId: 'ignore' },
    }),
  ],
});
`)
  if (ts)
    add('tsconfig.json', t`
{
  "extends": "$app/tsconfig",
  "include": ["src", "*"],
  "compilerOptions": {
    "allowJs": true,
    "checkJs": false,
    "strict": true,
    "skipLibCheck": true
  }
}
`)
  add('src/app.html', t`
<!doctype html>
<html lang="${plan.lang}">
  <head>
    <meta charset="utf-8" />
    ${iconLink(plan, '%sveltekit.assets%/')}
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${early(plan) && `<!-- Applies the saved ${multi ? 'theme' : 'language'} before the first paint. -->\n<script>\n  ${themeScript(plan)}\n</script>`}
    %sveltekit.head%
  </head>
  <body>
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
`)
  if (ts) add('src/app.d.ts', "import '@sveltejs/kit';\n\ndeclare global {\n  namespace App {}\n}\n")
  publicFiles(plan, 'static/')
  writeStyles(plan, 'src/app.css')
  svelteFiles({ ...plan, add: (path, ...rest) => add(path.replace(/^public\//, 'static/'), ...rest) })
  add(`src/routes/+layout.${x}`, 'export const prerender = true;\n')
  add('src/routes/+layout.svelte', t`
<script${lang}>
  ${needsSite(plan) && "import { goto } from '$app/navigation';"}
  ${menu && "import { page } from '$app/state';"}
  import '../app.css';
  ${ts && "import type { Snippet } from 'svelte';"}
  ${menu && "import SiteNav from '../components/ui/SiteNav.svelte';"}
  ${multi && "import ThemeSwitcher from '../components/ui/ThemeSwitcher.svelte';"}
  ${menu ? "import { pageDescription, pageTitle } from '../config/navigation';" : "import { project } from '../config/project';"}
  ${needsSite(plan) && "import { startSite } from '../library/site.js';"}

  let { children }${ts && ': { children: Snippet }'} = $props();
  ${menu && "const path = $derived(page.route.id ?? '/');"}
  ${needsSite(plan) && '$effect(() => startSite((_path, address) => goto(address)));'}
</script>

<svelte:head>
  <title>{${menu ? 'pageTitle(path)' : 'project.name'}}</title>
  ${menu
    ? `<meta name="description" content={pageDescription(path)} />
<meta property="og:title" content={pageTitle(path)} />
<meta property="og:description" content={pageDescription(path)} />${plan.config.siteUrl ? `\n<meta property="og:url" content={'${plan.config.siteUrl}' + path} />` : ''}
${metaTags(plan, plan.home).split('\n').filter((line) => !/og:(title|description|url)/.test(line)).join('\n')}`
    : `<meta name="description" content="${entities(aboutOf(plan, plan.home))}" />\n${metaTags(plan, plan.home).replace(/[{}]/g, (c) => `&#${c.charCodeAt(0)};`)}`}
</svelte:head>

{@render children()}
${menu && '<SiteNav />'}
${multi && '<ThemeSwitcher />'}
`)
  const page = (path: string, name: string, from: string) => add(`src/routes/${path}+page.svelte`, `<script${lang}>\n  import ${name} from '${from}';\n</script>\n\n<${name} />\n`)
  for (const p of plan.pages) page(p.path && p.path + '/', p.view, pagePath(p, p.path ? '../../' : '../', '.svelte'))
  if (plan.showcase) page('library/', 'Library', '../../views/Library.svelte')
  if (plan.examples) page('examples/', 'Examples', '../../examples/Examples.svelte')
  if (has('eslint'))
    add('eslint.config.js', t`
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
${ts && "import tseslint from 'typescript-eslint';"}

export default defineConfig([
  // Library scripts are kept as they were designed.
  globalIgnores(['build', '.svelte-kit', 'src/{templates,components}/*/*.js', 'src/library/{page,site}.js'${has('playwright') && ", 'playwright-report', 'test-results'"}]),
  js.configs.recommended,
  ${ts && 'tseslint.configs.recommended,'}
  svelte.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    files: ['**/*.svelte', '**/*.svelte.${x}'],
    ${ts && "languageOptions: { parserOptions: { extraFileExtensions: ['.svelte'], parser: tseslint.parser } },"}
  },
  // The project has no base path. Use resolve() from $app/paths once it gets one.
  { rules: { 'svelte/no-navigation-without-resolve': 'off'${ts && ", '@typescript-eslint/no-empty-object-type': 'off', '@typescript-eslint/no-namespace': 'off'"} } },
]);
`)
  playwright(plan, 5173)
  dockerStatic(plan, 'build')
  commonFiles(plan, { port: 5173, ignore: ['/build/', '/.svelte-kit/'], structure: structureOf(plan, [['src/routes', 'one folder for each address']]) })
}
