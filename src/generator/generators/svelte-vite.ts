import type { Plan } from '../types.ts'
import { present, t } from '../core/text.ts'
import { markOf, pagePath, pageViews, structureOf } from './library.ts'
import { commonFiles, hasExamples, packageJson, viteFiles, viteHtml } from './node.ts'
import { writeStyles } from './styles.ts'
import { needsSite } from './site.ts'
import { svelteFiles, WARNINGS } from './svelte.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, x, T, multi, menu, home, themes, defaultTheme, showcase } = plan
  const lang = ts ? ' lang="ts"' : ''
  plan.examples = hasExamples(plan)
  plan.prettier = { plugins: ['prettier-plugin-svelte'] }
  const verify = 'svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json'
  packageJson(plan, {
    dev: 'vite',
    build: ts ? `${verify} && vite build` : 'vite build',
    preview: 'vite preview',
    ...(ts && { typecheck: verify }),
  })
  viteHtml(plan, 'app', `/src/main.${x}`)
  viteFiles(plan, {
    imports: "import { svelte } from '@sveltejs/vite-plugin-svelte';",
    call: 'svelte()',
    testImports: "import { svelteTesting } from '@testing-library/svelte/vite';",
    testPlugins: ['svelteTesting()'],
  })
  add('svelte.config.js', t`
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/vite-plugin-svelte').SvelteConfig} */
export default {
  preprocess: vitePreprocess(),
  compilerOptions: {
    ${WARNINGS}
  },
};
`)
  if (ts)
    add('tsconfig.app.json', t`
{
  "extends": "@tsconfig/svelte/tsconfig.json",
  "compilerOptions": {
    "target": "es2023",
    "module": "esnext",
    "types": ["svelte", "vite/client"],
    "allowJs": true,
    "checkJs": false,
    "noEmit": true
  },
  "include": ["src/**/*.ts", "src/**/*.svelte"]
}
`)
  writeStyles(plan, 'src/app.css')
  svelteFiles(plan)
  add(`src/main.${x}`, t`
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app')${ts && '!'} });
`)
  const pages = present([...plan.pages.filter((page) => page.path).map((page) => [page.path, page.view]), showcase && ['library', 'Library'], plan.examples && ['examples', 'Examples']])
  add('src/App.svelte', t`
<script${lang}>
  ${menu && "import SiteNav from './components/ui/SiteNav.svelte';"}
  ${multi && "import ThemeSwitcher from './components/ui/ThemeSwitcher.svelte';"}
  ${plan.examples && "import Examples from './examples/Examples.svelte';"}
  ${menu && "import { pageDescription, pageTitle } from './config/navigation';"}
  ${pageViews(plan).map((page) => `import ${page.view} from '${pagePath(page, './', '.svelte')}';`).join('\n')}
  ${needsSite(plan) && "import { startSite } from './library/site.js';"}
  ${showcase && "import Library from './views/Library.svelte';"}
  ${pages.length > 0 && '\nconst path = window.location.pathname.slice(import.meta.env.BASE_URL.length);'}
  ${menu && `document.title = pageTitle('/' + path);\ndocument.querySelector('meta[name="description"]')?.setAttribute('content', pageDescription('/' + path));`}
  ${needsSite(plan) && '\n$effect(() => startSite());'}
</script>

${pages.length ? pages.map(([path, name], i) => `{${i ? ':else ' : '#'}if path === '${path}'}\n  <${name} />`).join('\n') + `\n{:else}\n  <${home.view} />\n{/if}` : `<${home.view} />`}
${menu && '<SiteNav />'}
${multi && '<ThemeSwitcher />'}
`)
  if (has('vitest')) {
    const other = themes.find((theme) => theme !== defaultTheme)
    add(`src/project.test.${x}`, t`
import { ${multi && 'fireEvent, '}render${multi && ', screen'} } from '@testing-library/svelte';
import { expect, test } from 'vitest';
${multi && "import ThemeSwitcher from './components/ui/ThemeSwitcher.svelte';"}
import ${home.view} from '${pagePath(home, './', '.svelte')}';

test('renders the home page', () => {
  const { container } = render(${home.view});
  expect(container.querySelector('.${markOf(home)}')?.children.length).toBeGreaterThan(0);
});

${multi && `test('switches the theme', async () => {
  render(ThemeSwitcher);
  const select = screen.getByRole${T('<HTMLSelectElement>')}('combobox');
  await fireEvent.change(select, { target: { value: '${other?.id}' } });
  expect(document.documentElement.dataset.theme).toBe('${other?.id}');
  expect(select.value).toBe('${other?.id}');
});`}
`)
  }
  if (has('eslint'))
    add('eslint.config.js', t`
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
${ts && "import tseslint from 'typescript-eslint';"}
import svelteConfig from './svelte.config.js';

export default defineConfig([
  // Library scripts are kept as they were designed.
  globalIgnores(['dist', 'coverage', 'src/{templates,components}/*/*.js', 'src/library/{page,site}.js'${has('playwright') && ", 'playwright-report', 'test-results'"}]),
  js.configs.recommended,
  ${ts && 'tseslint.configs.recommended,'}
  svelte.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    files: ['**/*.svelte', '**/*.svelte.${x}'],
    languageOptions: { parserOptions: { ${ts && "extraFileExtensions: ['.svelte'], parser: tseslint.parser, "}svelteConfig } },
  },
]);
`)
  commonFiles(plan, { port: 5173, structure: structureOf(plan, [['src/App.svelte', 'the root component']]) })
}
