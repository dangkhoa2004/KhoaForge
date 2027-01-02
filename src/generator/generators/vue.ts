// Components shared by Vue + Vite and Nuxt.
import type { LibraryItem, Plan } from '../types.ts'
import { templateHtml } from '../core/markup.ts'
import { t } from '../core/text.ts'
import { badgeFile } from './badge.ts'
import { iconFiles } from './icons.ts'
import { logoFiles } from './logos.ts'
import { blockImports, itemFiles, itemPath, navigationFile, showcase, TAGS, themeFiles, viewFiles } from './library.ts'
import { hasTasks, projectModule, tasks, VITE_URL } from './node.ts'
import { label, word } from './site.ts'

export function vueFiles(plan: Plan) {
  const { add, ts, T, x, multi } = plan
  const nuxt = plan.config.framework === 'nuxt'
  const lang = ts ? ' lang="ts"' : ''
  projectModule(plan)
  iconFiles(plan)
  badgeFile(plan)
  logoFiles(plan)
  themeFiles(plan)
  navigationFile(plan)
  if (plan.menu)
    add('src/components/ui/SiteNav.vue', t`
<script setup${lang}>
import { pages } from '../../config/navigation';
</script>

<template>
  <nav class="app site-nav" aria-label="${word(plan, 'pages')}">
    <ul>
      <li v-for="{ path, ${plan.lingual ? 'names' : 'name'} } in pages" :key="path">
        <${nuxt ? 'NuxtLink' : 'RouterLink'} ${':to="path">' + (plan.lingual ? '<span v-for="(text, lang) in names" :key="lang" :lang="lang">{{ text }}</span>' : '{{ name }}')}</${nuxt ? 'NuxtLink' : 'RouterLink'}>
      </li>
    </ul>
  </nav>
</template>
`)
  viewFiles(plan, '.vue', (page, tags) => t`
<script setup${lang}>
${blockImports(page, (c) => `import ${c.component} from '${itemPath(c, '../', '.vue')}';`)}
</script>

<template>
  <main class="page-blocks">
    ${tags}
  </main>
</template>
`)
  if (multi)
    add('src/components/ui/ThemeSwitcher.vue', t`
<script setup${lang}>
import { onMounted, onScopeDispose, ref } from 'vue';
import { defaultTheme, isTheme, themes } from '../../themes/theme-config';
import { readTheme, setTheme, subscribe } from '../../themes/theme-store';

const theme = ref(defaultTheme);
const update = () => {
  theme.value = readTheme();
};
onMounted(update);
onScopeDispose(subscribe(update));

function change(event${T(': Event')}) {
  const { value } = event.target${T(' as HTMLSelectElement')};
  if (isTheme(value)) setTheme(value);
}
</script>

<template>
  <label class="app theme-switcher">
    ${label(plan, 'theme')}
    <select class="input select" :value="theme" @change="change">
      <option v-for="{ id, name } in themes" :key="id" :value="id">{{ name }}</option>
    </select>
  </label>
</template>
`)
  if (plan.items.some((item) => item.js))
    add(`src/library/use-behavior.${x}`, t`
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';

// Runs the script of a library item on the element with ref="root", and stops it on unmount.
export function useBehavior(mount${T(': (element: HTMLElement) => () => void')}) {
  const root = useTemplateRef${T('<HTMLElement>')}('root');
  let stop${T(': (() => void) | undefined')};
  onMounted(() => {
    if (root.value) stop = mount(root.value);
  });
  onBeforeUnmount(() => stop?.());
}
`)
  itemFiles(plan, (item: LibraryItem, dir: string, cls: string) =>
    add(`${dir}/${item.component}.vue`, `<script setup${lang}>
import '../../library/base.css';
import './${item.id}.css';
${item.js ? `import { useBehavior } from '../../library/use-behavior';\nimport { mount } from './${item.id}.behavior.js';\n\nuseBehavior(mount);\n` : ''}</script>

<template>
  <div ${item.js ? 'ref="root" ' : ''}class="${cls}">
${templateHtml(item.html, 4)}
  </div>
</template>
`))
  if (plan.showcase) {
    const link = nuxt ? 'NuxtLink' : 'RouterLink'
    const router = nuxt || plan.has('vue-router')
    add('src/views/Library.vue', t`
<script setup${lang}>
${plan.badges.length > 0 && "import Badge from '../components/ui/Badge.vue';"}
${plan.icons.length > 0 && "import Icon from '../components/ui/Icon.vue';"}
${plan.components.map((c) => `import ${c.component} from '${itemPath(c, '../', '.vue')}';`).join('\n')}
${!router && '\nconst home = import.meta.env.BASE_URL;'}
</script>

<template>
  ${showcase(plan, { ...TAGS, home: router ? `<${link} to="/">Back to the page</${link}>` : '<a :href="home">Back to the page</a>' })}
</template>
`)
  }
  if (plan.examples) vueExamples(plan, lang)
}

export function vueExamples(plan: Plan, lang: string) {
  const { has, add, T, x } = plan
  const nuxt = plan.config.framework === 'nuxt'
  const cards: string[] = []
  const card = (name: string, content: string) => {
    cards.push(name)
    add(`src/examples/${name}.vue`, content)
  }
  if (has('motion'))
    card('MotionExample', t`
<script setup${lang}>
import { motion, MotionConfig } from 'motion-v';
</script>

<template>
  <MotionConfig reduced-motion="user">
    <motion.section
      class="card"
      :initial="{ opacity: 0, y: 16 }"
      :animate="{ opacity: 1, y: 0 }"
      :while-hover="{ y: -4 }"
    >
      <h2>Motion</h2>
      <p>This card fades in and rises when you point at it.</p>
    </motion.section>
  </MotionConfig>
</template>
`)
  if (has('pinia')) {
    add(`src/examples/store.${x}`, t`
import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useCounter = defineStore('counter', () => {
  const count = ref(0);
  const increment = () => count.value++;
  const decrement = () => count.value--;
  return { count, increment, decrement };
});
`)
    card('CounterExample', t`
<script setup${lang}>
import { useCounter } from './store';

const counter = useCounter();
</script>

<template>
  <section class="card">
    <h2>Pinia</h2>
    <div class="counter">
      <button class="button secondary" type="button" aria-label="Decrease" @click="counter.decrement">−</button>
      <output>{{ counter.count }}</output>
      <button class="button secondary" type="button" aria-label="Increase" @click="counter.increment">+</button>
    </div>
  </section>
</template>
`)
  }
  if (hasTasks(plan)) {
    tasks(plan, nuxt ? "'/tasks.json'" : VITE_URL)
    const query = has('tanstack-query')
    card('TasksExample', t`
<script setup${lang}>
${query ? "import { useQuery } from '@tanstack/vue-query';" : "import { onMounted, ref } from 'vue';"}
import { fetchTasks${!query && T(', type Task')} } from './tasks';

${query ? "const { data: tasks, error } = useQuery({ queryKey: ['tasks'], queryFn: fetchTasks });" : `const tasks = ref${T('<Task[]>')}();
const error = ref(false);

onMounted(async () => {
  try {
    tasks.value = await fetchTasks();
  } catch {
    error.value = true;
  }
});`}
</script>

<template>
  <section class="card">
    <h2>Tasks</h2>
    <p v-if="error" role="alert">The tasks could not be loaded.</p>
    <p v-else-if="!tasks">Loading…</p>
    <ul v-else>
      <li v-for="task in tasks" :key="task.id">{{ task.title }}{{ task.done ? ' (done)' : '' }}</li>
    </ul>
  </section>
</template>
`)
  }
  const router = has('vue-router') || nuxt
  add('src/examples/Examples.vue', t`
<script setup${lang}>
${cards.map((name) => `import ${name} from './${name}.vue';`).join('\n')}
${!router && '\nconst home = import.meta.env.BASE_URL;'}
</script>

<template>
  <main class="app wrap">
    <h1>Examples</h1>
    <p class="lead">Working samples of the selected libraries. Delete this folder when you are done.</p>
    ${router ? `<${nuxt ? 'NuxtLink' : 'RouterLink'} to="/">Back to the page</${nuxt ? 'NuxtLink' : 'RouterLink'}>` : '<a :href="home">Back to the page</a>'}
    <div class="examples">
      ${cards.map((name) => `<${name} />`).join('\n')}
    </div>
  </main>
</template>
`)
}
