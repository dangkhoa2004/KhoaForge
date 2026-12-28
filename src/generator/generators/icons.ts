// src/components/ui/icons: the selected drawings in one module, and one component that shows them.
import type { Plan } from '../types.ts'
import type { IconRecord } from '../../lib/types.ts'
import { jsString, t } from '../core/text.ts'

const SVG = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'
export const svgAttributes = SVG
export const iconData = (icons: IconRecord[], { ts, x = ts ? 'ts' : 'js' }: { ts: boolean; x?: 'ts' | 'js' }) =>
  `// Icons from the KhoaForge library, MIT License. Drawn on a grid of 24 by 24.\nexport const icons = {\n${icons.map((i: IconRecord) => `  ${i.name}: ${jsString(i.path)},`).join('\n')}\n}${x === 'ts' ? ' as const' : ''};\n${x === 'ts' ? '\nexport type IconName = keyof typeof icons;\n' : ''}`

export function iconFiles(plan: Plan, dir = 'src/components/ui/') {
  const { icons, x, ts, add, config } = plan
  if (!icons.length) return
  add(`${dir}icons.${x}`, iconData(icons, plan))
  const lang = ts ? ' lang="ts"' : ''
  const kind = config.framework
  if (/vue|nuxt/.test(kind))
    add(`${dir}Icon.vue`, t`
<script setup${lang}>
import { icons${ts && ', type IconName'} } from './icons';

${ts ? 'defineProps<{ name: IconName }>();' : 'defineProps({ name: { type: String, required: true } });'}
</script>

<template>
  <svg class="icon" ${SVG}>
    <path :d="icons[name]" />
  </svg>
</template>
`)
  else if (/svelte/.test(kind))
    add(`${dir}Icon.svelte`, t`
<script${lang}>
  import { icons${ts && ', type IconName'} } from './icons';

  let { name }${ts && ': { name: IconName }'} = $props();
</script>

<svg class="icon" ${SVG}>
  <path d={icons[name]} />
</svg>
`)
  else if (kind === 'astro')
    add(`${dir}Icon.astro`, t`
---
import { icons${ts && ', type IconName'} } from './icons';

${ts && 'interface Props {\n  name: IconName;\n}\n'}
const { name } = Astro.props;
---

<svg class="icon" ${SVG}><path d={icons[name]} /></svg>
`)
  else if (kind === 'angular')
    add(`${dir}icon.ts`, t`
import { Component, computed, input } from '@angular/core';
import { type IconName, icons } from './icons';

@Component({
  selector: 'app-icon',
  template: \`<svg class="icon" ${SVG}><path [attr.d]="path()" /></svg>\`,
  styles: ':host { display: contents; }',
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => icons[this.name()]);
}
`)
  else
    add(`${dir}Icon.${x}x`, t`
import { icons${ts && ', type IconName'} } from './icons';

export function Icon({ name }${ts && ': { name: IconName }'}) {
  return (
    <svg
      className="icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
`)
}
export const svgOf = (icon: IconRecord) => `<svg class="icon" ${SVG}><path d="${icon.path}" /></svg>`
