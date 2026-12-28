import type { Framework, FrameworkId } from '../types.ts'
import { DOTNET, FLUTTER, NPM, VAADIN } from './versions.ts'

const NODE: Pick<Framework, 'languages' | 'packageManagers'> = { languages: ['typescript', 'javascript'], packageManagers: ['npm', 'pnpm', 'yarn'] }

// `load` keeps every generator out of the page until its framework is chosen.
export const FRAMEWORKS: Record<FrameworkId, Framework> = {
  'react-vite': {
    name: 'React + Vite', accent: '#61dafb', mark: 'Re', versions: [NPM.react], ...NODE,
    prod: ['react', 'react-dom'],
    dev: ['vite', '@vitejs/plugin-react'],
    ts: ['typescript', '@types/node', '@types/react', '@types/react-dom'],
    load: () => import('../generators/react-vite.ts'),
  },
  'vue-vite': {
    name: 'Vue + Vite', accent: '#42b883', mark: 'Vu', versions: [NPM.vue], ...NODE,
    prod: ['vue'],
    dev: ['vite', '@vitejs/plugin-vue'],
    ts: ['typescript', '@types/node', '@vue/tsconfig', 'vue-tsc'],
    load: () => import('../generators/vue-vite.ts'),
  },
  'svelte-vite': {
    name: 'Svelte + Vite', accent: '#ff5d2b', mark: 'Sv', versions: [NPM.svelte], ...NODE,
    prod: [],
    dev: ['svelte', 'vite', '@sveltejs/vite-plugin-svelte'],
    ts: ['typescript', '@types/node', '@tsconfig/svelte', 'svelte-check'],
    load: () => import('../generators/svelte-vite.ts'),
  },
  nextjs: {
    name: 'Next.js', accent: '#9aa0aa', mark: 'Nx', versions: [NPM.next], ...NODE,
    prod: ['next', 'react', 'react-dom'],
    dev: [],
    ts: ['typescript', '@types/node', '@types/react', '@types/react-dom'],
    load: () => import('../generators/nextjs.ts'),
  },
  angular: {
    name: 'Angular', accent: '#dd0031', mark: 'Ng', versions: [NPM['@angular/core']], ...NODE, languages: ['typescript'],
    prod: ['@angular/common', '@angular/compiler', '@angular/core', '@angular/platform-browser', '@angular/router', 'rxjs', 'tslib'],
    dev: ['@angular/build', '@angular/cli', '@angular/compiler-cli', 'typescript'],
    ts: [],
    load: () => import('../generators/angular.ts'),
  },
  nuxt: {
    name: 'Nuxt', accent: '#00dc82', mark: 'Nu', versions: [NPM.nuxt], ...NODE,
    prod: ['nuxt', 'vue', 'vue-router'], dev: [], ts: ['typescript', 'vue-tsc', '@types/node'],
    load: () => import('../generators/nuxt.ts'),
  },
  sveltekit: {
    name: 'SvelteKit', accent: '#ff3e00', mark: 'Sk', versions: [NPM['@sveltejs/kit']], ...NODE,
    prod: [], dev: ['svelte', 'vite', '@sveltejs/kit', '@sveltejs/adapter-static', '@sveltejs/vite-plugin-svelte'],
    ts: ['typescript', 'svelte-check', '@types/node'],
    load: () => import('../generators/sveltekit.ts'),
  },
  astro: {
    name: 'Astro', accent: '#bc52ee', mark: 'As', versions: [NPM.astro], ...NODE,
    prod: ['astro'], dev: [], ts: ['typescript', '@astrojs/check', '@types/node'],
    load: () => import('../generators/astro.ts'),
  },
  blazor: {
    name: 'Blazor', accent: '#7b5cd6', mark: 'Bl', versions: ['.NET ' + DOTNET.sdk],
    languages: ['csharp'], packageManagers: [], prod: [], dev: [], ts: [],
    load: () => import('../generators/blazor.ts'),
  },
  vaadin: {
    name: 'Vaadin', accent: '#00b4f0', mark: 'Va', versions: [VAADIN.version],
    languages: ['java'], packageManagers: [], prod: [], dev: [], ts: [],
    load: () => import('../generators/vaadin.ts'),
  },
  'flutter-web': {
    name: 'Flutter Web', accent: '#54c5f8', mark: 'Fl', versions: [FLUTTER.version],
    languages: ['dart'], packageManagers: [], prod: [], dev: [], ts: [],
    load: () => import('../generators/flutter-web.ts'),
  },
  html: {
    name: 'HTML + CSS', accent: '#f0652f', mark: 'Ht', versions: ['5'],
    languages: ['javascript'], packageManagers: [],
    prod: [], dev: [], ts: [],
    load: () => import('../generators/html.ts'),
  },
}
