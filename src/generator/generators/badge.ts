// The Badge component of each framework, and the separate badge download.
import type { BadgeView, Plan } from '../types.ts'
import { markdown, t } from '../core/text.ts'
import { entities } from '../core/markup.ts'
import { iconFiles, svgOf } from './icons.ts'
import { badgesCss, themesCss, tokensCss } from './styles.ts'

const variants = (plan: Plan) => {
  const icons = plan.badges.some((b) => b.icon)
  return `const variants = {\n${plan.badges
    .map((b) => `  ${b.id}: { look: '${b.look}', tone: '${b.tone}', size: '${b.size}', shape: '${b.shape}'${icons ? `, icon: ${b.icon ? `'${b.icon.name}'` : 'null'}` : ''} },`)
    .join('\n')}\n}${plan.ts ? ' as const' : ''};`
}
const names = (list: string[]) => [...new Set(list)].map((x) => `'${x}'`).join(' | ')
const SIZE = "'sm' | 'md' | 'lg'"
const SHAPE = "'rounded' | 'pill' | 'square'"
const classes = (size: string, shape: string) => '`badge badge-${style.look} badge-tone-${style.tone} badge-${' + size + '} badge-${' + shape + '}`'

export function badgeFile(plan: Plan, dir = 'src/components/ui/') {
  if (!plan.badges.length) return
  const { ts, add, config, x } = plan
  const used = plan.badges.filter((b) => b.icon)
  const first = plan.badges[0].id
  if (/vue|nuxt/.test(config.framework))
    add(`${dir}Badge.vue`, t`
<script setup${ts && ' lang="ts"'}>
import { computed } from 'vue';
${used.length > 0 && "import Icon from './Icon.vue';"}

${variants(plan)}

${ts
    ? `const props = defineProps<{\n  variant: keyof typeof variants;\n  size?: ${SIZE};\n  shape?: ${SHAPE};\n}>();`
    : `const props = defineProps({\n  variant: { type: String, default: '${first}' },\n  size: { type: String, default: undefined },\n  shape: { type: String, default: undefined },\n});`}
const style = computed(() => variants[props.variant]);
</script>

<template>
  <span
    :class="[
      'badge',
      \`badge-\${style.look}\`,
      \`badge-tone-\${style.tone}\`,
      \`badge-\${size ?? style.size}\`,
      \`badge-\${shape ?? style.shape}\`,
    ]"
  >
    ${used.length > 0 && '<Icon v-if="style.icon" :name="style.icon" />'}
    <slot />
  </span>
</template>
`)
  else if (/svelte/.test(config.framework))
    add(`${dir}Badge.svelte`, t`
${ts && `<script lang="ts" module>\n  export type BadgeVariant = ${names(plan.badges.map((b) => b.id))};\n</script>`}

<script${ts && ' lang="ts"'}>
  ${ts && "import type { Snippet } from 'svelte';"}
  ${used.length > 0 && "import Icon from './Icon.svelte';"}

  ${ts && `interface Props {\n  variant: BadgeVariant;\n  size?: ${SIZE};\n  shape?: ${SHAPE};\n  children: Snippet;\n}`}

  ${variants(plan)}

  let { variant, size, shape, children }${ts && ': Props'} = $props();
  const style = $derived(variants[variant]);
</script>

<span
  class="badge badge-{style.look} badge-tone-{style.tone} badge-{size ?? style.size} badge-{shape ?? style.shape}"
>
  ${used.length > 0 && '{#if style.icon}\n  <Icon name={style.icon} />\n{/if}'}
  {@render children()}
</span>
`)
  else if (config.framework === 'astro')
    add(`${dir}Badge.astro`, t`
---
${used.length > 0 && "import Icon from './Icon.astro';"}

${variants(plan)}

${ts && `interface Props {\n  variant: keyof typeof variants;\n  size?: ${SIZE};\n  shape?: ${SHAPE};\n}\n`}
const { variant, size, shape } = Astro.props;
const style = variants[variant];
---

<span class:list={['badge', \`badge-\${style.look}\`, \`badge-tone-\${style.tone}\`, \`badge-\${size ?? style.size}\`, \`badge-\${shape ?? style.shape}\`]}>${used.length > 0 && '{style.icon && <Icon name={style.icon} />}'}<slot /></span>
`)
  else if (config.framework === 'angular')
    add(`${dir}badge.ts`, t`
import { Component, computed, input } from '@angular/core';
${used.length > 0 && "import { Icon } from './icon';"}

${variants(plan)}

@Component({
  selector: 'app-badge',
  ${used.length > 0 && 'imports: [Icon],'}
  template: \`${used.length > 0 && '@if (style().icon; as icon) {\n      <app-icon [name]="icon" />\n    }\n    '}<ng-content />\`,
  host: { '[class]': 'classes()' },
})
export class Badge {
  readonly variant = input.required<keyof typeof variants>();
  readonly size = input<${SIZE}>();
  readonly shape = input<${SHAPE}>();
  protected readonly style = computed(() => variants[this.variant()]);
  protected readonly classes = computed(() => {
    const { look, tone, size, shape } = this.style();
    return \`badge badge-\${look} badge-tone-\${tone} badge-\${this.size() ?? size} badge-\${this.shape() ?? shape}\`;
  });
}
`)
  else if (config.framework === 'react-vite' || config.framework === 'nextjs')
    add(`${dir}Badge.${x}x`, t`
${ts && "import type { ReactNode } from 'react';"}
${used.length > 0 && "import { Icon } from './Icon';"}

${variants(plan)}

${ts && `interface BadgeProps {\n  variant: keyof typeof variants;\n  size?: ${SIZE};\n  shape?: ${SHAPE};\n  children: ReactNode;\n}`}

export function Badge({ variant, size, shape, children }${ts && ': BadgeProps'}) {
  const style = variants[variant];
  return (
    <span
      className={${classes('size ?? style.size', 'shape ?? style.shape')}}
    >
      ${used.length > 0 && '{style.icon && <Icon name={style.icon} />}'}
      {children}
    </span>
  );
}
`)
}

export const htmlBadge = (b: BadgeView) =>
  `<span class="badge badge-${b.look} badge-tone-${b.tone} badge-${b.size} badge-${b.shape}">${b.icon ? svgOf(b.icon) : ''}${entities(b.text)}</span>`

export function badgeKit(plan: Plan) {
  const { add, badges, config, themes, defaultTheme, icons } = plan
  // Frameworks outside npm get the markup, which works everywhere.
  const html = !['react-vite', 'nextjs', 'vue-vite', 'nuxt', 'svelte-vite', 'sveltekit', 'astro', 'angular'].includes(config.framework)
  // Only the icons that a badge really shows belong in this download.
  const tag = config.framework === 'angular' ? 'app-badge' : 'Badge'
  const used = icons.filter((i) => badges.some((b) => b.icon === i))
  const small = { ...plan, icons: used }
  if (!html) {
    badgeFile(small, '')
    iconFiles(small, '')
  }
  add('badge.css', badgesCss() + (used.length ? '\n.icon {\n  flex: none;\n}\n' : ''))
  add('tokens.css', tokensCss(small))
  add('themes.css', themesCss({ ...plan, multi: themes.length > 1 }))
  const examples = badges.map((b) => (html ? htmlBadge(b) : `<${tag} variant="${b.id}">${entities(b.text)}</${tag}>`)).join('\n')
  add('example.html', `<!doctype html>
<html lang="en" data-theme="${defaultTheme.id}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Badges</title>
    <link rel="stylesheet" href="tokens.css" />
    <link rel="stylesheet" href="themes.css" />
    <link rel="stylesheet" href="badge.css" />
    <style>
      body {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        padding: 2rem;
        background: var(--background);
        font-family: var(--font-body);
      }
    </style>
  </head>
  <body>
    ${badges.map(htmlBadge).join('\n    ')}
  </body>
</html>
`)
  add('README.md', t`
# Badges

Open \`example.html\` to see every badge.

## Use

1. Copy the files into your project${!html && ', for example into `src/components/ui`'}.
2. Load \`tokens.css\`, \`themes.css\` and \`badge.css\` once${!html && ', for example in your entry file'}.

\`\`\`html
${examples}
\`\`\`

The colours come from custom properties. ${themes.length > 1 ? `Set \`data-theme\` on \`<html>\` to one of ${themes.map((x) => `\`${x.id}\``).join(', ')} to change them.` : 'Change `themes.css` to use your own.'}

Variants: ${badges.map((b) => markdown(b.id)).join(', ')}. ${!html && 'Optional properties: `size` (sm, md, lg) and `shape` (rounded, pill, square).'}
`)
}
