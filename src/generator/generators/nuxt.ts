import type { Plan } from '../types.ts'
import { t } from '../core/text.ts'
import { pagePath, structureOf } from './library.ts'
import { aboutOf, faviconOf, metaOf, needsSite, publicFiles } from './site.ts'
import { commonFiles, dockerBuild, dockerIgnore, early, hasExamples, packageJson, playwright, themeScript } from './node.ts'
import { CATALOG } from '../catalog/versions.ts'
import { jsString } from '../core/text.ts'
import { writeStyles } from './styles.ts'
import { vueFiles } from './vue.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, multi, menu, config } = plan
  const lang = ts ? ' lang="ts"' : ''
  plan.examples = hasExamples(plan)
  packageJson(plan, {
    dev: 'nuxt dev', build: 'nuxt build', ...(has('github-pages') && { generate: 'nuxt generate' }), preview: 'nuxt preview', postinstall: 'nuxt prepare',
    ...(ts && { typecheck: 'nuxt typecheck' }),
  })
  const icon = faviconOf(plan)
  const modules = [has('pinia') && "'@pinia/nuxt'", has('eslint') && "'@nuxt/eslint'"].filter(Boolean)
  add(`nuxt.config.${plan.x}`, t`
${has('tailwind') && "import tailwindcss from '@tailwindcss/vite';\n"}
export default defineNuxtConfig({
  compatibilityDate: '${CATALOG.checkedAt}',
  srcDir: 'src/',
  telemetry: false,
  // Components are imported by name, so that every file shows what it uses.
  components: false,
  ${modules.length > 0 && `modules: [${modules.join(', ')}],`}
  css: ['~/style.css'],
  // Library markup relies on the white space between inline elements.
  vue: { compilerOptions: { whitespace: 'preserve' } },
  ${ts && 'typescript: { tsConfig: { compilerOptions: { allowJs: true } } },'}
  ${has('tailwind') && 'vite: { plugins: [tailwindcss()] },'}
  ${has('github-pages') ? '// One page at a time, because Windows locks files that are written twice. Files such as blog.html,\n// so that an address needs no slash at the end.\nnitro: { prerender: { concurrency: 1, autoSubfolderIndex: false } },' : '// One page at a time, because Windows locks files that are written twice.\nnitro: { prerender: { concurrency: 1 } },'}
  app: {
    head: {
      ${!plan.lingual && `htmlAttrs: { lang: '${plan.lang}' },`}
      title: ${jsString(config.name)},
      meta: [
        { name: 'description', content: ${jsString(aboutOf(plan, plan.home))} },
        ${metaOf(plan, plan.home).map(([kind, name, content]) => `{ ${kind}: '${name}', content: ${jsString(content)} },`).join('\n')}
      ],
      link: [{ rel: 'icon', type: '${icon.type}', href: ${has('github-pages') ? "`${process.env.NUXT_APP_BASE_URL ?? '/'}" + icon.path + '`' : `'/${icon.path}'`} }],
      ${early(plan) && `// Applies the saved ${multi ? 'theme' : 'language'} before the first paint.\nscript: [{ innerHTML: \`${themeScript(plan)}\` }],`}
    },
  },
});
`)
  if (ts)
    add('tsconfig.json', t`
{
  "files": [],
  "references": [
    { "path": "./.nuxt/tsconfig.app.json" },
    { "path": "./.nuxt/tsconfig.server.json" },
    { "path": "./.nuxt/tsconfig.shared.json" },
    { "path": "./.nuxt/tsconfig.node.json" }
  ]
}
`)
  publicFiles(plan, 'public/')
  writeStyles(plan, 'src/style.css')
  vueFiles(plan)
  add('src/app.vue', t`
${(multi || menu || needsSite(plan)) && t`
<script setup${lang}>
${menu && "import SiteNav from './components/ui/SiteNav.vue';"}
${multi && "import ThemeSwitcher from './components/ui/ThemeSwitcher.vue';"}
${menu && "import { pageDescription, pageTitle } from './config/navigation';"}
${needsSite(plan) && "import { startSite } from './library/site.js';"}

${menu && `const route = useRoute();
useHead({ title: () => pageTitle(route.path) });
useSeoMeta({
  description: () => pageDescription(route.path),
  ogTitle: () => pageTitle(route.path),
  ogDescription: () => pageDescription(route.path),${plan.config.siteUrl ? `\n  ogUrl: () => '${plan.config.siteUrl}' + route.path,` : ''}
});`}
${plan.lingual && `// The browser may have applied another language already.
useHead({ htmlAttrs: { lang: import.meta.client ? document.documentElement.lang : '${plan.lang}' } });`}
${needsSite(plan) && `let stop${plan.T(': (() => void) | undefined')};
onMounted(() => {
  stop = startSite((path) => navigateTo(path));
});
onScopeDispose(() => stop?.());`}
</script>
`}

<template>
  <NuxtPage />
  ${menu && '<SiteNav />'}
  ${multi && '<ThemeSwitcher />'}
</template>
`)
  const page = (path: string, name: string, from: string) => add(`src/pages/${path}.vue`, `<script setup${lang}>\nimport ${name} from '${from}';\n</script>\n\n<template>\n  <${name} />\n</template>\n`)
  for (const p of plan.pages) page(p.path || 'index', p.view, pagePath(p, '../', '.vue'))
  if (plan.showcase) page('library', 'Library', '../views/Library.vue')
  if (plan.examples) page('examples', 'Examples', '../examples/Examples.vue')
  if (has('eslint'))
    add('eslint.config.mjs', t`
import withNuxt from './.nuxt/eslint.config.mjs';

export default withNuxt(
  // Library scripts and markup are kept as they were designed.
  { ignores: ['src/{templates,components}/*/*.js', 'src/library/{page,site}.js'${has('playwright') && ", 'playwright-report/**', 'test-results/**'"}] },
  {
    files: ['src/{templates,components}/*/*.vue'],
    rules: { 'vue/attributes-order': 'off', 'vue/html-self-closing': 'off', 'vue/multi-word-component-names': 'off' },
  },
  { files: ['src/{views,examples}/*.vue'], rules: { 'vue/multi-word-component-names': 'off' } },
);
`)
  playwright(plan, 3000)
  if (has('docker')) {
    plan.dockerPort = 3000
    dockerIgnore(plan, ['.nuxt', '.output', ...(has('playwright') ? ['playwright-report', 'test-results'] : [])])
    // The postinstall script reads the configuration, so the sources have to be there first.
    add('Dockerfile', dockerBuild(plan).replace(/COPY package\.json .*\n(RUN .* install\n)COPY \. \.\n/, 'COPY . .\n$1') + `\nFROM ${CATALOG.nodeImage}\nWORKDIR /app\nENV NODE_ENV=production PORT=3000\nCOPY --from=build --chown=node:node /app/.output ./.output\nUSER node\nEXPOSE 3000\nCMD ["node", ".output/server/index.mjs"]\n`)
  }
  commonFiles(plan, { port: 3000, ignore: ['/.nuxt/', '/.output/'], structure: structureOf(plan, [['src/pages', 'one file for each address'], ['src/app.vue', 'the root component']]) })
}
