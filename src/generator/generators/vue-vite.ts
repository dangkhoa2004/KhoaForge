import type { Plan } from '../types.ts'
import { present, t } from '../core/text.ts'
import { markOf, pagePath, structureOf } from './library.ts'
import { commonFiles, hasExamples, packageJson, viteFiles, viteHtml } from './node.ts'
import { writeStyles } from './styles.ts'
import { vueFiles } from './vue.ts'
import { needsSite, word } from './site.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, x, multi, menu, home, themes, defaultTheme, showcase } = plan
  const lang = ts ? ' lang="ts"' : ''
  plan.examples = hasExamples(plan)
  const router = has('vue-router')
  packageJson(plan, {
    dev: 'vite',
    build: ts ? 'vue-tsc -b && vite build' : 'vite build',
    preview: 'vite preview',
    ...(ts && { typecheck: 'vue-tsc -b' }),
  })
  viteHtml(plan, 'app', `/src/main.${x}`)
  viteFiles(plan, { imports: "import vue from '@vitejs/plugin-vue';", call: "vue({ template: { compilerOptions: { whitespace: 'preserve' } } })" })
  if (ts)
    add('tsconfig.app.json', t`
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "types": ["vite/client"],
    "allowJs": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src/**/*.ts", "src/**/*.vue"]
}
`)
  writeStyles(plan, 'src/style.css')
  vueFiles(plan)
  add(`src/main.${x}`, t`
${has('tanstack-query') && "import { VueQueryPlugin } from '@tanstack/vue-query';"}
${has('pinia') && "import { createPinia } from 'pinia';"}
import { createApp } from 'vue';
import './style.css';
import App from './App.vue';
${router && "import { router } from './router';"}

createApp(App)${has('pinia') && '.use(createPinia())'}${has('tanstack-query') && '.use(VueQueryPlugin)'}${router && '.use(router)'}.mount('#app');
`)
  if (router) {
    add(`src/router.${x}`, t`
import { createRouter, createWebHistory } from 'vue-router';
${menu && "import { pageDescription, pageTitle } from './config/navigation';"}
import ${home.view} from '${pagePath(home, './', '.vue')}';

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: ${home.view} },
    ${plan.pages.filter((page) => page.path).map((page) => `{ path: '/${page.path}', component: () => import('${pagePath(page, './', '.vue')}') },`).join('\n')}
    ${showcase && "{ path: '/library', component: () => import('./views/Library.vue') },"}
    ${plan.examples && "{ path: '/examples', component: () => import('./examples/Examples.vue') },"}
    { path: '/:path(.*)*', component: () => import('./NotFound.vue') },
  ],
  // Works for links such as #pricing and for the back button.
  scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash } : { top: 0 }),
});

${menu && 'router.afterEach((to) => {\n  document.title = pageTitle(to.path);\n  document.querySelector(\'meta[name="description"]\')?.setAttribute(\'content\', pageDescription(to.path));\n});'}
`)
    add('src/NotFound.vue', t`
<template>
  <main class="app wrap">
    <h1>${word(plan, 'missing')}</h1>
    <RouterLink to="/">${word(plan, 'back')}</RouterLink>
  </main>
</template>
`)
  }
  const pages = present([showcase && ['library', 'Library'], plan.examples && ['examples', 'Examples']])
  const site = needsSite(plan)
  add('src/App.vue', t`
${(!router || multi || menu || site) && t`
<script setup${lang}>
${site && "import { onMounted, onScopeDispose } from 'vue';"}
${site && router && "import { useRouter } from 'vue-router';"}
${menu && "import SiteNav from './components/ui/SiteNav.vue';"}
${multi && "import ThemeSwitcher from './components/ui/ThemeSwitcher.vue';"}
${!router && plan.examples && "import Examples from './examples/Examples.vue';"}
${!router && `import ${home.view} from '${pagePath(home, './', '.vue')}';`}
${site && "import { startSite } from './library/site.js';"}
${!router && showcase && "import Library from './views/Library.vue';"}
${!router && pages.length > 0 && '\nconst path = window.location.pathname.slice(import.meta.env.BASE_URL.length);'}
${site && `
${router ? 'const router = useRouter();\n' : ''}let stop${plan.T(': (() => void) | undefined')};
onMounted(() => {
  stop = startSite(${router ? '(path) => router.push(path)' : ''});
});
onScopeDispose(() => stop?.());`}
</script>
`}

<template>
  ${router ? '<RouterView />' : pages.length ? pages.map(([path, name], i) => `<${name} v-${i ? 'else-' : ''}if="path === '${path}'" />`).join('\n') + `\n<${home.view} v-else />` : `<${home.view} />`}
  ${menu && '<SiteNav />'}
  ${multi && '<ThemeSwitcher />'}
</template>
`)
  if (has('vitest')) {
    const other = themes.find((theme) => theme !== defaultTheme)
    add(`src/project.test.${x}`, t`
import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
${multi && "import ThemeSwitcher from './components/ui/ThemeSwitcher.vue';"}
import ${home.view} from '${pagePath(home, './', '.vue')}';

test('renders the home page', () => {
  expect(mount(${home.view}).get('.${markOf(home)}').element.children.length).toBeGreaterThan(0);
});

${multi && `test('switches the theme', async () => {
  const select = mount(ThemeSwitcher).get${plan.T('<HTMLSelectElement>')}('select');
  await select.setValue('${other?.id}');
  expect(document.documentElement.dataset.theme).toBe('${other?.id}');
  expect(select.element.value).toBe('${other?.id}');
});`}
`)
  }
  if (has('eslint'))
    add('eslint.config.js', t`
import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
${ts && "import tseslint from 'typescript-eslint';"}

export default defineConfig([
  // Library scripts are kept as they were designed.
  globalIgnores(['dist', 'coverage', 'src/{templates,components}/*/*.js', 'src/library/{page,site}.js'${has('playwright') && ", 'playwright-report', 'test-results'"}]),
  js.configs.recommended,
  ${ts && 'tseslint.configs.recommended,'}
  pluginVue.configs['flat/essential'],
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  ${ts && "{ files: ['**/*.vue'], languageOptions: { parserOptions: { parser: tseslint.parser } } },"}
  { rules: { 'vue/multi-word-component-names': 'off' } },
]);
`)
  commonFiles(plan, {
    port: 5173,
    structure: structureOf(plan, [['src/App.vue', 'the root component'], ...(router ? [[`src/router.${x}`, 'the routes'] as const] : [])]),
  })
}

