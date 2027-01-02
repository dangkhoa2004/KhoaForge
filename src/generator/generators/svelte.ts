// Components shared by Svelte + Vite and SvelteKit.
import type { LibraryItem, Plan } from '../types.ts'
import { templateHtml } from '../core/markup.ts'
import { t } from '../core/text.ts'
import { badgeFile } from './badge.ts'
import { iconFiles } from './icons.ts'
import { logoFiles } from './logos.ts'
import { blockImports, itemFiles, itemPath, navigationFile, showcase, TAGS, themeFiles, viewFiles } from './library.ts'
import { projectModule, tasks, VITE_URL } from './node.ts'
import { label, word } from './site.ts'

export function svelteFiles(plan: Plan) {
  const { add, has, ts, T, multi } = plan
  const kit = plan.config.framework === 'sveltekit'
  const lang = ts ? ' lang="ts"' : ''
  const home = kit ? '<a href="./">Back to the page</a>' : '<a href={import.meta.env.BASE_URL}>Back to the page</a>'
  projectModule(plan)
  iconFiles(plan)
  badgeFile(plan)
  logoFiles(plan)
  themeFiles(plan)
  navigationFile(plan)
  if (plan.menu)
    add('src/components/ui/SiteNav.svelte', t`
<script${lang}>
  ${kit && "import { page } from '$app/state';"}
  import { pages } from '../../config/navigation';
  ${!kit && '\nconst base = import.meta.env.BASE_URL.slice(0, -1);\nconst current = window.location.pathname.slice(base.length);'}
</script>

<nav class="app site-nav" aria-label="${word(plan, 'pages')}">
  <ul>
    {#each pages as { path, ${plan.lingual ? 'names' : 'name'} } (path)}
      <li>
        <a href={${kit ? "path.slice(1) || './'" : 'base + path'}} aria-current={path === ${kit ? 'page.route.id' : 'current'} ? 'page' : undefined}>${plan.lingual ? '{#each Object.entries(names) as [lang, text] (lang)}<span {lang}>{text}</span>{/each}' : '{name}'}</a>
      </li>
    {/each}
  </ul>
</nav>
`)
  viewFiles(plan, '.svelte', (page, tags) => t`
<script${lang}>
  ${blockImports(page, (c) => `import ${c.component} from '${itemPath(c, '../', '.svelte')}';`)}
</script>

<main class="page-blocks">
  ${tags}
</main>
`)
  if (multi)
    add('src/components/ui/ThemeSwitcher.svelte', t`
<script${lang}>
  import { defaultTheme, isTheme${T(', type ThemeId')}, themes } from '../../themes/theme-config';
  import { readTheme, setTheme, subscribe } from '../../themes/theme-store';

  let theme = $state${T('<ThemeId>')}(defaultTheme);
  $effect(() => {
    theme = readTheme();
    return subscribe(() => {
      theme = readTheme();
    });
  });
</script>

<label class="app theme-switcher">
  ${label(plan, 'theme')}
  <select
    class="input select"
    value={theme}
    onchange={({ currentTarget }) => {
      if (isTheme(currentTarget.value)) setTheme(currentTarget.value);
    }}
  >
    {#each themes as { id, name } (id)}
      <option value={id}>{name}</option>
    {/each}
  </select>
</label>
`)
  itemFiles(plan, (item: LibraryItem, dir: string, cls: string) =>
    add(`${dir}/${item.component}.svelte`, `<script${lang}>
  import '../../library/base.css';
  import './${item.id}.css';
${item.js ? `  import { mount } from './${item.id}.behavior.js';\n` : ''}</script>

<div ${item.js ? '{@attach mount} ' : ''}class="${cls}">
${templateHtml(item.html, 2)}
</div>
`))
  if (plan.showcase)
    add('src/views/Library.svelte', t`
<script${lang}>
  ${plan.badges.length > 0 && "import Badge from '../components/ui/Badge.svelte';"}
  ${plan.icons.length > 0 && "import Icon from '../components/ui/Icon.svelte';"}
  ${plan.components.map((c) => `import ${c.component} from '${itemPath(c, '../', '.svelte')}';`).join('\n')}
</script>

${showcase(plan, { ...TAGS, home })}
`)
  if (plan.examples) {
    tasks(plan, kit ? "'/tasks.json'" : VITE_URL)
    const query = has('tanstack-query')
    add('src/examples/TasksExample.svelte', t`
<script${lang}>
  ${query && "import { createQuery } from '@tanstack/svelte-query';"}
  import { fetchTasks } from './tasks';

  ${query ? "const tasks = createQuery(() => ({ queryKey: ['tasks'], queryFn: fetchTasks }));" : 'const tasks = fetchTasks();'}
</script>

<section class="card">
  <h2>Tasks</h2>
  ${query ? `{#if tasks.isPending}
  <p>Loading…</p>
{:else if tasks.isError}
  <p role="alert">The tasks could not be loaded.</p>
{:else}
  <ul>
    {#each tasks.data as task (task.id)}
      <li>{task.title}{task.done ? ' (done)' : ''}</li>
    {/each}
  </ul>
{/if}` : `{#await tasks}
  <p>Loading…</p>
{:then list}
  <ul>
    {#each list as task (task.id)}
      <li>{task.title}{task.done ? ' (done)' : ''}</li>
    {/each}
  </ul>
{:catch}
  <p role="alert">The tasks could not be loaded.</p>
{/await}`}
</section>
`)
    add('src/examples/Examples.svelte', t`
<script${lang}>
  ${query && "import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';"}
  import TasksExample from './TasksExample.svelte';
  ${query && '\nconst client = new QueryClient();'}
</script>

<main class="app wrap">
  <h1>Examples</h1>
  <p class="lead">Working samples of the selected libraries. Delete this folder when you are done.</p>
  ${home}
  <div class="examples">
    ${query ? '<QueryClientProvider {client}>\n  <TasksExample />\n</QueryClientProvider>' : '<TasksExample />'}
  </div>
</main>
`)
  }
}
// Library markup keeps the attributes it was designed with.
export const WARNINGS = `// Library markup is kept as it was designed.
  warningFilter: ({ filename, code }) =>
    !(code.startsWith('a11y') && /[\\\\/](templates|components)[\\\\/]/.test(filename ?? '')),`
