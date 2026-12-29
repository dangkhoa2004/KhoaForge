// Ready-made configurations. The tests generate every one of them.
import type { ConfigInput, FrameworkId } from '../types.ts'

interface Preset {
  id: string
  name: string
  config: ConfigInput & { framework: FrameworkId }
}
const preset = (id: string, name: string, framework: FrameworkId, config: ConfigInput): Preset => ({ id, name, config: { framework, name: id + '-app', ...config } })
export const PRESETS = [
  preset('site', 'React Website', 'react-vite', {
    pages: [
      { path: '', name: 'Home', templateId: '', blocks: ['mega-navbar', 'aurora-mesh', 'feature-grid', 'quote-carousel', 'newsletter-cta', 'studio-footer'] },
      { path: 'pricing', name: 'Pricing', templateId: '', blocks: ['pro-pricing', 'plan-comparison', 'faq-stack'] },
      { path: 'blog', name: 'Blog', templateId: 'field-notes', blocks: [] },
      { path: 'login', name: 'Log in', templateId: 'curtain-auth', blocks: [] },
    ],
    themeIds: ['light', 'dark'], defaultThemeId: 'light', deps: ['eslint', 'vitest'],
  }),
  preset('saas', 'React SaaS', 'react-vite', {
    templateId: 'saas-landing', themeIds: ['dark', 'light', 'ocean'], defaultThemeId: 'dark',
    selectedComponents: ['pro-pricing', 'feature-grid', 'newsletter-cta'], selectedIcons: ['home', 'user', 'chart'],
    selectedBadges: ['info', 'pill', 'success'], deps: ['eslint', 'prettier'],
  }),
  preset('dashboard', 'Next.js Dashboard', 'nextjs', {
    templateId: 'atlas-admin', themeIds: ['light', 'dark'], defaultThemeId: 'light',
    selectedComponents: ['revenue-chart', 'weekly-kpi', 'invoice-table'], selectedIcons: ['home', 'chart', 'user', 'search'],
    selectedBadges: ['success', 'warning', 'error'], deps: ['tailwind', 'tanstack-query', 'eslint', 'vitest'],
  }),
  preset('shop', 'Nuxt Shop', 'nuxt', {
    templateId: 'mono-objects', themeIds: ['light', 'dark'], defaultThemeId: 'light',
    selectedComponents: ['product-card'], selectedBadges: ['pill'], deps: ['pinia', 'eslint'],
  }),
  preset('blog', 'Astro Blog', 'astro', {
    templateId: 'field-notes', themeIds: ['light', 'dark'], defaultThemeId: 'light', selectedBadges: ['info'], deps: ['eslint', 'prettier'],
  }),
  preset('portfolio', 'HTML Portfolio', 'html', {
    templateId: 'minh-portfolio', themeIds: ['dark', 'light'], defaultThemeId: 'dark', selectedBadges: ['status'],
  }),
]
