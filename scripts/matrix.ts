// The projects that test-generated.ts builds and check-built.ts opens.
import { BADGES } from '../src/generator/catalog/badges.ts'
import { COMPONENT_IDS, ICON_IDS } from '../src/generator/catalog/library.ts'
import { newTheme, THEME_IDS, themeOf } from '../src/generator/catalog/themes.ts'
import { defaultConfig, validate } from '../src/generator/core/validate.ts'
import type { ConfigInput } from '../src/generator/types.ts'

const TOOLS = ['tailwind', 'vitest', 'playwright', 'eslint', 'prettier', 'docker', 'github-actions']
const js: ConfigInput = { language: 'javascript' }
const full: ConfigInput = {
  selectedComponents: COMPONENT_IDS, themeIds: THEME_IDS, selectedIcons: ICON_IDS, selectedBadges: BADGES.map((b) => b.id),
  badgeOptions: { custom: { text: `<b> {x} & @"it's" $y`, tone: 'error', size: 'lg', shape: 'square' }, success: { icon: 'home' } },
}
const some: ConfigInput = { selectedComponents: ['holo-card', 'invoice-table', 'markdown-pad'], themeIds: ['light', 'dark'], selectedIcons: ['home', 'search'], selectedBadges: ['success', 'count'] }
// Several pages, two of them made of components, and a theme of its own.
const site: ConfigInput = {
  pages: [
    { path: '', name: 'Trang chủ', translation: 'Home', description: 'Trang đầu của "cửa hàng"', templateId: '', blocks: ['mega-navbar', 'aurora-mesh', 'pro-pricing', 'studio-footer'] },
    { path: 'bang-gia', name: `Giá "A" & <b>'s {x} @y $z`, translation: 'Pricing', templateId: '', blocks: ['plan-comparison', 'faq-stack'] },
    { path: 'blog', name: 'Blog', templateId: 'field-notes', blocks: [] },
    { path: 'dang-nhap', name: 'Đăng nhập', translation: 'Sign in', description: 'Vào <tài khoản>', templateId: 'curtain-auth', blocks: [] },
  ],
  customThemes: [{ ...newTheme(themeOf('light'), [], 'Biển Đêm')!, radius: 0.5, font: 'serif' }], themeIds: ['dark', 'custom-1'],
  siteLanguages: ['vi', 'en'], siteUrl: 'https://example.com/shop',
  // A picture of one pixel.
  images: { a1b2c3d4: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }, favicon: 'a1b2c3d4', shareImage: 'a1b2c3d4',
  edits: {
    // A text and a link on something that is no button, in both languages.
    'aurora-mesh': { texts: { vi: { 0: `Cực "quang" & 's {x} $y` }, en: { 0: 'Northern lights' } }, links: { 0: 'page:1' } },
    // The script writes this button and the price as well.
    'pro-pricing': { texts: { vi: { 7: 'Chọn gói', s1: '590.000 ₫', 2: '590.000 ₫' }, en: { 7: 'Pick this' } }, links: { 11: 'page:3', 0: 'https://example.com/' } },
    'mega-navbar': { texts: { vi: { 1: 'Sản phẩm', s1: 'Ghi chép ngoài trời' } }, links: { 5: 'page:2' } },
    'plan-comparison': { links: { 6: 'page:0' } },
    'field-notes': { texts: { vi: { 3: 'Mặt yên tĩnh', 4: 'của thiết kế.' } }, pictures: { 9: { id: 'a1b2c3d4', alt: 'Một trang "giấy"' } } },
  },
}

export const MATRIX: Record<string, ConfigInput> = {
  'react-full': { framework: 'react-vite', ...full, templateId: 'saas-landing', deps: [...TOOLS, 'motion', 'radix', 'react-router', 'zustand', 'tanstack-query', 'axios', 'react-hook-form', 'zod'] },
  'react-js': { framework: 'react-vite', ...js, ...some, packageManager: 'yarn', templateId: 'atlas-admin', deps: ['eslint', 'vitest', 'redux', 'axios', 'react-hook-form'] },
  'react-minimal': { framework: 'react-vite', templateId: 'curtain-auth' },
  'vue-full': { framework: 'vue-vite', ...full, templateId: 'mono-objects', deps: [...TOOLS, 'motion', 'vue-router', 'pinia', 'tanstack-query', 'axios', 'zod'] },
  'vue-js': { framework: 'vue-vite', ...js, ...some, packageManager: 'pnpm', templateId: 'margin-docs', deps: ['eslint', 'vitest', 'zod'] },
  'vue-minimal': { framework: 'vue-vite', templateId: 'field-notes' },
  'svelte-full': { framework: 'svelte-vite', ...full, templateId: 'minh-portfolio', deps: [...TOOLS, 'tanstack-query', 'axios', 'zod'] },
  'svelte-js': { framework: 'svelte-vite', ...js, ...some, templateId: 'field-notes', deps: ['eslint', 'vitest', 'axios'] },
  'svelte-minimal': { framework: 'svelte-vite', templateId: 'curtain-auth' },
  'next-full': { framework: 'nextjs', ...full, packageManager: 'pnpm', templateId: 'pulse-analytics', deps: [...TOOLS, 'motion', 'radix', 'redux', 'tanstack-query', 'axios', 'react-hook-form', 'zod'] },
  'next-js': { framework: 'nextjs', ...js, ...some, templateId: 'mono-objects', deps: ['eslint', 'vitest', 'zustand', 'react-hook-form'] },
  'next-minimal': { framework: 'nextjs', templateId: 'saas-landing' },
  'angular-full': { framework: 'angular', ...full, templateId: 'bento-app', deps: TOOLS },
  'angular-minimal': { framework: 'angular', packageManager: 'pnpm', templateId: 'muse-ai' },
  'nuxt-full': { framework: 'nuxt', ...full, templateId: 'atlas-admin', deps: [...TOOLS.filter((x) => x !== 'vitest'), 'pinia', 'axios', 'zod'] },
  'nuxt-js': { framework: 'nuxt', packageManager: 'pnpm', ...js, ...some, templateId: 'uptime-status', deps: ['eslint'] },
  'sveltekit-full': { framework: 'sveltekit', ...full, templateId: 'offset-office', deps: [...TOOLS.filter((x) => x !== 'vitest'), 'axios', 'zod'] },
  'sveltekit-js': { framework: 'sveltekit', packageManager: 'pnpm', ...js, ...some, templateId: 'deep-ocean', deps: ['eslint'] },
  'astro-full': { framework: 'astro', ...full, templateId: 'minh-portfolio', deps: TOOLS.filter((x) => x !== 'vitest') },
  'astro-js': { framework: 'astro', packageManager: 'pnpm', ...js, ...some, templateId: 'kinetic-story', deps: ['eslint'] },
  'blazor-full': { framework: 'blazor', ...full, templateId: 'atlas-admin', deps: ['github-actions'] },
  'blazor-minimal': { framework: 'blazor', templateId: 'saas-landing' },
  'vaadin-full': { framework: 'vaadin', ...full, templateId: 'pulse-analytics', deps: ['github-actions'] },
  'vaadin-minimal': { framework: 'vaadin', templateId: 'saas-landing' },
  'flutter-full': { framework: 'flutter-web', ...full, templateId: 'bento-app', deps: ['github-actions'] },
  'flutter-minimal': { framework: 'flutter-web', templateId: 'deep-ocean' },
  'react-site': { framework: 'react-vite', ...site, deps: ['eslint', 'vitest', 'vercel', 'github-pages'] },
  'vue-site': { framework: 'vue-vite', ...site, deps: ['eslint', 'vitest', 'netlify', 'github-pages'] },
  'svelte-site': { framework: 'svelte-vite', ...site, deps: ['eslint', 'vitest', 'github-pages'] },
  'next-site': { framework: 'nextjs', ...site, deps: ['eslint', 'vitest', 'github-pages'] },
  'angular-site': { framework: 'angular', ...site, deps: ['eslint', 'vitest', 'github-pages'] },
  'nuxt-site': { framework: 'nuxt', ...site, deps: ['eslint', 'github-pages'] },
  'sveltekit-site': { framework: 'sveltekit', ...site, deps: ['eslint', 'github-pages'] },
  'astro-site': { framework: 'astro', ...site, deps: ['eslint', 'github-pages'] },
  'html-site': { framework: 'html', ...site, deps: ['github-pages'] },
  'blazor-site': { framework: 'blazor', ...site, deps: ['github-pages'] },
  'vaadin-site': { framework: 'vaadin', ...site },
  'flutter-site': { framework: 'flutter-web', ...site, deps: ['github-pages'] },
}

export function configOf(id: string, templateId?: string) {
  const { config, errors } = validate({ ...defaultConfig(MATRIX[id].framework), ...MATRIX[id], ...(templateId && { templateId }), name: 'kf-' + id, author: `Ada "Quote" O'Neil`, description: `Checks <b>, {braces}, "quotes", it's & @at \`ticks\` \${x} $y </script>` })
  if (!config) throw Error(`${id}: ${JSON.stringify(errors)}`)
  config.defaultThemeId = config.themeIds.at(-1)!
  return config
}
