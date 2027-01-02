// src/components/ui/logos: selected brand, bank, dev and country flag logos, plus a component.
import { LOGOS_VERSION } from '../../lib/logos.ts'
import { SITE } from '../catalog/versions.ts'
import { entities } from '../core/markup.ts'
import { jsString, json, markdown, t } from '../core/text.ts'
import type { Plan, PlanLogo } from '../types.ts'

export const htmlLogo = (logo: PlanLogo, cls = 'class') =>
  `<img ${cls}="logo-img" src="${logo.url}" alt="${entities(logo.name)}" loading="lazy" />`

export const logoData = (logos: PlanLogo[], { ts, x = ts ? 'ts' : 'js' }: { ts: boolean; x?: 'ts' | 'js' }) =>
  `// Logos from KhoaForge / vnlogos@${LOGOS_VERSION} (MIT License). Brand marks belong to their respective owners.\nexport const logos = {\n${logos
    .map(
      (l) =>
        `  ${jsString(l.key)}: { name: ${jsString(l.name)}, tab: ${jsString(l.tab)}, url: ${jsString(l.url)}${l.bin ? `, bin: ${jsString(l.bin)}` : ''}${l.emoji ? `, emoji: ${jsString(l.emoji)}` : ''} },`,
    )
    .join('\n')}\n}${x === 'ts' ? ' as const' : ''};\n${x === 'ts' ? '\nexport type LogoName = keyof typeof logos;\n' : ''}`

export function logoFiles(plan: Plan, dir = 'src/components/ui/') {
  const { logos, x, ts, add, config } = plan
  if (!logos.length) return
  add(`${dir}logos.${x}`, logoData(logos, plan))
  const lang = ts ? ' lang="ts"' : ''
  const kind = config.framework
  if (/vue|nuxt/.test(kind))
    add(`${dir}Logo.vue`, t`
<script setup${lang}>
import { computed } from 'vue';
import { logos${ts && ', type LogoName'} } from './logos';

const props = ${ts ? 'defineProps<{ name: LogoName; size?: number }>();' : 'defineProps({ name: { type: String, required: true }, size: { type: Number, default: 40 } });'}
const item = computed(() => logos[props.name]);
</script>

<template>
  <img
    class="logo-img"
    :src="item.url"
    :alt="item.name"
    :height="size ?? 40"
    loading="lazy"
  />
</template>
`)
  else if (/svelte/.test(kind))
    add(`${dir}Logo.svelte`, t`
<script${lang}>
  import { logos${ts && ', type LogoName'} } from './logos';

  let { name, size = 40 }${ts && ': { name: LogoName; size?: number }'} = $props();
  const item = $derived(logos[name]);
</script>

<img class="logo-img" src={item.url} alt={item.name} height={size} loading="lazy" />
`)
  else if (kind === 'astro')
    add(`${dir}Logo.astro`, t`
---
import { logos${ts && ', type LogoName'} } from './logos';

${ts && 'interface Props {\n  name: LogoName;\n  size?: number;\n}\n'}
const { name, size = 40 } = Astro.props;
const item = logos[name];
---

<img class="logo-img" src={item.url} alt={item.name} height={size} loading="lazy" />
`)
  else if (kind === 'angular')
    add(`${dir}logo.ts`, t`
import { Component, computed, input } from '@angular/core';
import { type LogoName, logos } from './logos';

@Component({
  selector: 'app-logo',
  template: '<img class="logo-img" [src]="item().url" [alt]="item().name" [attr.height]="size()" loading="lazy" />',
  styles: ':host { display: inline-flex; }',
})
export class Logo {
  readonly name = input.required<LogoName>();
  readonly size = input(40);
  protected readonly item = computed(() => logos[this.name()]);
}
`)
  else
    add(`${dir}Logo.${x}x`, t`
import { logos${ts && ', type LogoName'} } from './logos';

export function Logo({ name, size = 40 }${ts && ': { name: LogoName; size?: number }'}) {
  const item = logos[name];
  return <img className="logo-img" src={item.url} alt={item.name} height={size} loading="lazy" />;
}
`)
}

// Standalone logo kit download.
export function logoKit(plan: Plan) {
  const { add, logos, config } = plan
  const web = !['html', 'blazor', 'vaadin', 'flutter-web'].includes(config.framework)
  if (web) logoFiles(plan, '')
  add(
    'logos.json',
    json({
      source: `${SITE}logos/`,
      upstream: `vnlogos@${LOGOS_VERSION}`,
      license: 'MIT',
      logos: logos.map(({ key, tab, id, name, url, bin, emoji }) => ({
        key,
        tab,
        id,
        name,
        url,
        ...(bin ? { bin } : {}),
        ...(emoji ? { emoji } : {}),
      })),
    }),
  )
  add('example.html', t`
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Logos</title>
    <style>
      body {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 1.25rem;
        padding: 2rem;
        font-family: system-ui, sans-serif;
        background: #0b0c10;
        color: #f3f4f6;
      }
      figure {
        margin: 0;
        padding: 1rem;
        border: 1px solid #262936;
        border-radius: 12px;
        display: grid;
        justify-items: center;
        gap: 0.75rem;
        text-align: center;
        font-size: 0.8125rem;
      }
      .logo-img {
        max-width: 100%;
        height: 40px;
        object-fit: contain;
      }
    </style>
  </head>
  <body>
${logos.map((l) => `    <figure>${htmlLogo(l)}<figcaption>${entities(l.name)}</figcaption></figure>`).join('\n')}
  </body>
</html>
`)
  add('README.md', t`
# Logos

${logos.length} logos from [KhoaForge Logos](${SITE}logos/) (powered by \`vnlogos@${LOGOS_VERSION}\`, MIT License). Brand marks belong to their respective owners.

Open \`example.html\` in a browser to preview every selected logo, or read \`logos.json\` for the CDN URLs and metadata.

## Selected

${logos.map((l) => `- \`${markdown(l.key)}\` — ${markdown(l.name)}${l.bin ? ` (BIN ${l.bin})` : ''}`).join('\n')}
`)
}
