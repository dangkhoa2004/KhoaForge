// What a project can add. The resolver reads these fields, the UI only displays them.
//   frameworks  where a generator really implements the choice
//   prod/dev/ts npm packages: an array, or an object keyed by framework ('*' is the fallback).
//               `ts` packages are dev dependencies of TypeScript projects only.
//   instead     what to offer when a framework cannot use the choice
//   exclusive   only one choice of the same group can be active
//   kind        'tool' writes configuration files and adds no package
import type { Dependency, FrameworkId, PackageName } from '../types.ts'

const REACT: FrameworkId[] = ['react-vite', 'nextjs']
const NODE: FrameworkId[] = ['react-vite', 'vue-vite', 'svelte-vite', 'nextjs']
const VITE: FrameworkId[] = [...NODE, 'angular', 'nuxt', 'sveltekit', 'astro']
const ALL: FrameworkId[] = [...VITE, 'html']

export const CATEGORIES = [
  'ui',
  'routing',
  'state',
  'data',
  'forms',
  'testing',
  'quality',
  'devops',
]

export const DEPENDENCIES: Record<string, Dependency> = {
  tailwind: {
    name: 'Tailwind CSS',
    category: 'ui',
    frameworks: VITE,
    keywords: 'css utility style',
    dev: { '*': ['tailwindcss', '@tailwindcss/vite'], nextjs: ['tailwindcss', '@tailwindcss/postcss'], angular: ['tailwindcss', '@tailwindcss/postcss'] },
    text: ['CSS theo utility, cấu hình kiểu v4 ngay trong tệp CSS.', 'Utility-first CSS, configured the v4 way in the CSS file.'],
  },
  motion: {
    name: 'Motion',
    category: 'ui',
    frameworks: [...REACT, 'vue-vite'],
    keywords: 'animation framer',
    prod: { '*': ['motion'], 'vue-vite': ['motion-v'] },
    text: ['Chuyển động khai báo, tôn trọng chế độ giảm chuyển động.', 'Declarative animation that respects reduced motion.'],
  },
  radix: {
    name: 'Radix UI',
    category: 'ui',
    frameworks: REACT,
    keywords: 'dialog accessible headless primitives',
    prod: ['radix-ui'],
    text: ['Primitive không style, có sẵn bàn phím và ARIA.', 'Unstyled primitives with keyboard and ARIA support.'],
  },
  'react-router': {
    name: 'React Router',
    category: 'routing',
    frameworks: ['react-vite'],
    keywords: 'route navigation spa',
    prod: ['react-router'],
    instead: { 'vue-vite': ['vue-router'] },
    text: ['Điều hướng phía client, kèm trang chủ và trang 404.', 'Client-side routing with a home and a not-found page.'],
  },
  'vue-router': {
    name: 'Vue Router',
    category: 'routing',
    frameworks: ['vue-vite'],
    keywords: 'route navigation spa',
    prod: ['vue-router'],
    instead: { 'react-vite': ['react-router'] },
    text: ['Router chính thức của Vue, kèm trang chủ và trang 404.', 'The official Vue router with a home and a not-found page.'],
  },
  zustand: {
    name: 'Zustand',
    category: 'state',
    exclusive: 'state',
    frameworks: REACT,
    keywords: 'store state',
    prod: ['zustand'],
    instead: { 'vue-vite': ['pinia'], nuxt: ['pinia'] },
    text: ['Store nhỏ gọn dùng qua hook.', 'A small store used through hooks.'],
  },
  redux: {
    name: 'Redux Toolkit',
    category: 'state',
    exclusive: 'state',
    frameworks: REACT,
    keywords: 'store state slice rtk',
    prod: ['@reduxjs/toolkit', 'react-redux'],
    instead: { 'vue-vite': ['pinia'], nuxt: ['pinia'] },
    text: ['Store Redux với slice và hook có kiểu.', 'A Redux store with a slice and typed hooks.'],
  },
  pinia: {
    name: 'Pinia',
    category: 'state',
    exclusive: 'state',
    frameworks: ['vue-vite', 'nuxt'],
    keywords: 'store state vuex',
    prod: { '*': ['pinia'], nuxt: ['pinia', '@pinia/nuxt'] },
    instead: { 'react-vite': ['zustand', 'redux'], nextjs: ['zustand', 'redux'] },
    text: ['Store chính thức của Vue, đã đăng ký plugin.', 'The official Vue store, registered as a plugin.'],
  },
  'tanstack-query': {
    name: 'TanStack Query',
    category: 'data',
    frameworks: NODE,
    keywords: 'react query fetch cache server state',
    prod: {
      '*': ['@tanstack/react-query'],
      'vue-vite': ['@tanstack/vue-query'],
      'svelte-vite': ['@tanstack/svelte-query'],
    },
    text: ['Tải, lưu đệm và làm mới dữ liệu từ server.', 'Fetches, caches and refreshes server data.'],
  },
  axios: {
    name: 'Axios',
    category: 'data',
    frameworks: [...NODE, 'nuxt', 'sveltekit'],
    keywords: 'http client request',
    prod: ['axios'],
    text: ['HTTP client thay cho fetch.', 'An HTTP client in place of fetch.'],
  },
  'react-hook-form': {
    name: 'React Hook Form',
    category: 'forms',
    frameworks: REACT,
    keywords: 'form validation input',
    prod: ['react-hook-form'],
    text: ['Form ít render lại, kèm form liên hệ mẫu.', 'Forms with few re-renders, plus a sample contact form.'],
  },
  zod: {
    name: 'Zod',
    category: 'forms',
    frameworks: [...NODE, 'nuxt', 'sveltekit'],
    keywords: 'schema validation parse',
    prod: ['zod'],
    text: ['Khai báo schema và kiểm tra dữ liệu lúc chạy.', 'Schemas that validate data at runtime.'],
  },
  vitest: {
    name: 'Vitest',
    category: 'testing',
    exclusive: 'runner',
    frameworks: [...NODE, 'angular'],
    keywords: 'unit test',
    dev: {
      'react-vite': ['vitest', 'jsdom', '@testing-library/react', '@testing-library/dom', '@testing-library/jest-dom'],
      nextjs: ['vitest', 'vite', '@vitejs/plugin-react', 'jsdom', '@testing-library/react', '@testing-library/dom', '@testing-library/jest-dom'],
      'vue-vite': ['vitest', 'jsdom', '@vue/test-utils'],
      angular: ['vitest', 'jsdom'],
      'svelte-vite': ['vitest', 'jsdom', '@testing-library/svelte'],
    },
    text: ['Unit test nhanh, kèm test mẫu chạy được.', 'Fast unit tests with a working sample.'],
  },
  playwright: {
    name: 'Playwright',
    category: 'testing',
    frameworks: VITE,
    keywords: 'e2e browser test',
    dev: ['@playwright/test'],
    text: ['Test đầu cuối trên trình duyệt thật.', 'End-to-end tests in a real browser.'],
  },
  eslint: {
    name: 'ESLint',
    category: 'quality',
    frameworks: VITE,
    keywords: 'lint',
    dev: {
      '*': ['eslint', '@eslint/js', 'globals'],
      'react-vite': ['eslint', '@eslint/js', 'globals', 'eslint-plugin-react-hooks', 'eslint-plugin-react-refresh'],
      'vue-vite': ['eslint', '@eslint/js', 'globals', 'eslint-plugin-vue', 'vue-eslint-parser'],
      'svelte-vite': ['eslint', '@eslint/js', 'globals', 'eslint-plugin-svelte'],
      sveltekit: ['eslint', '@eslint/js', 'globals', 'eslint-plugin-svelte'],
      astro: ['eslint', '@eslint/js', 'globals', 'eslint-plugin-astro', 'typescript-eslint', 'typescript'],
      angular: ['eslint', '@eslint/js', 'angular-eslint', 'typescript-eslint'],
      nuxt: ['eslint', '@nuxt/eslint', 'typescript'],
      nextjs: ['eslint', 'eslint-config-next'],
    },
    ts: { '*': ['typescript-eslint'], nextjs: [], angular: [], nuxt: [], astro: [] },
    text: ['Flat config khớp với framework và ngôn ngữ.', 'A flat config matched to the framework and language.'],
  },
  prettier: {
    name: 'Prettier',
    category: 'quality',
    frameworks: VITE,
    keywords: 'format style',
    dev: { '*': ['prettier'], 'svelte-vite': ['prettier', 'prettier-plugin-svelte'], sveltekit: ['prettier', 'prettier-plugin-svelte'], astro: ['prettier', 'prettier-plugin-astro'] },
    text: ['Định dạng mã bằng một lệnh.', 'Formats the code with one command.'],
  },
  docker: {
    name: 'Docker',
    category: 'devops',
    kind: 'tool',
    frameworks: ALL,
    keywords: 'container image',
    text: ['Dockerfile nhiều bước và .dockerignore.', 'A multi-stage Dockerfile and .dockerignore.'],
  },
  'github-actions': {
    name: 'GitHub Actions',
    category: 'devops',
    kind: 'tool',
    frameworks: [...VITE, 'blazor', 'vaadin', 'flutter-web'],
    keywords: 'ci workflow',
    text: ['Workflow chạy kiểm tra và build khi push.', 'A workflow that checks and builds on push.'],
  },
  'github-pages': {
    name: 'GitHub Pages',
    category: 'devops',
    kind: 'tool',
    frameworks: [...ALL, 'blazor', 'flutter-web'],
    keywords: 'deploy host publish',
    text: ['Workflow tự đưa dự án lên GitHub Pages mỗi lần push.', 'A workflow that publishes the project to GitHub Pages on every push.'],
  },
  vercel: {
    name: 'Vercel',
    category: 'devops',
    kind: 'tool',
    frameworks: ALL,
    keywords: 'deploy host publish',
    text: ['vercel.json với lệnh build, thư mục và điều hướng.', 'A vercel.json with the build, the folder and the redirects.'],
  },
  netlify: {
    name: 'Netlify',
    category: 'devops',
    kind: 'tool',
    frameworks: ALL,
    keywords: 'deploy host publish',
    text: ['netlify.toml với lệnh build, thư mục và điều hướng.', 'A netlify.toml with the build, the folder and the redirects.'],
  },
}

// Packages that only make sense for a combination of choices.
export const BUNDLES: { when: string[]; prod: PackageName[] }[] = [{ when: ['react-hook-form', 'zod'], prod: ['@hookform/resolvers'] }]

// These add a working sample to the examples page.
export const EXAMPLES = ['motion', 'radix', 'zustand', 'redux', 'pinia', 'tanstack-query', 'axios', 'react-hook-form', 'zod']

export const dependenciesOf = (framework: FrameworkId) =>
  Object.keys(DEPENDENCIES).filter((id) => DEPENDENCIES[id].frameworks.includes(framework))
