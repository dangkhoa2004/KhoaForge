import type { Plan, PlanPage } from '../types.ts'
import { jsString, t } from '../core/text.ts'
import { CATALOG } from '../catalog/versions.ts'
import { commonFiles, dockerBuild, dockerIgnore, early, hasExamples, packageJson, playwright, themeScript } from './node.ts'
import { reactFiles, reactTests } from './react.ts'
import { addressOf, faviconOf, needsSite, publicFiles, shareUrl } from './site.ts'
import { pagePath, structureOf } from './library.ts'
import { writeStyles } from './styles.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, x, multi } = plan
  plan.examples = hasExamples(plan)
  packageJson(plan, {
    dev: 'next dev',
    build: 'next build',
    start: 'next start',
    ...(ts && { typecheck: 'next typegen && tsc --noEmit' }),
  })
  // The workflow for GitHub Pages sets BASE_PATH. The site then is written as files.
  const pagesHost = has('github-pages')
  const base = pagesHost && 'const basePath = process.env.BASE_PATH;\n'
  const standalone = pagesHost ? `// Files for GitHub Pages, where the workflow sets the path.\n...(basePath === undefined ? {${has('docker') ? " output: 'standalone' " : ''}} : { output: 'export', basePath }),` : has('docker') && "output: 'standalone',"
  add(ts ? 'next.config.ts' : 'next.config.js', ts
    ? t`
import type { NextConfig } from 'next';

${base}
const nextConfig: NextConfig = {
  ${standalone}
  poweredByHeader: false,
};

export default nextConfig;
`
    : t`
${base}
/** @type {import('next').NextConfig} */
const nextConfig = {
  ${standalone}
  poweredByHeader: false,
};

export default nextConfig;
`)
  if (ts)
    add('tsconfig.json', t`
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }]
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
`)
  if (has('tailwind')) add('postcss.config.mjs', "const config = {\n  plugins: { '@tailwindcss/postcss': {} },\n};\n\nexport default config;\n")
  publicFiles(plan, 'public/')
  const icon = faviconOf(plan)
  const image = shareUrl(plan)
  const titleIn = (page: PlanPage) => (page.path ? `pageTitle('/${page.path}')` : 'project.name')
  const aboutIn = (page: PlanPage) => (page.path ? `pageDescription('/${page.path}')` : page.description ? jsString(page.description) : 'project.description')
  const social = (page: PlanPage) => `openGraph: {
  type: 'website',
  title: ${titleIn(page)},
  description: ${aboutIn(page)},${plan.config.siteUrl ? `\n  url: ${jsString(addressOf(plan, page))},` : ''}${image ? `\n  images: [${jsString(image)}],` : ''}
},`
  writeStyles(plan, 'src/app/globals.css', '../')
  reactFiles(plan, { tasksUrl: "'/tasks.json'" })

  add(`src/app/layout.${x}x`, t`
${ts && "import type { Metadata } from 'next';\nimport type { ReactNode } from 'react';"}
import { project } from '../config/project';
import './globals.css';
${plan.menu && "import { SiteNav } from '../components/ui/SiteNav';"}
${needsSite(plan) && "import { SiteStart } from '../components/ui/SiteStart';"}
${multi && "import { ThemeSwitcher } from '../components/ui/ThemeSwitcher';\nimport { ThemeProvider } from '../themes/ThemeProvider';"}

export const metadata${plan.T(': Metadata')} = {
  title: project.name,
  description: project.description,
  icons: { icon: { url: ${has('github-pages') ? "`${process.env.BASE_PATH ?? ''}/" + icon.path + '`' : `'/${icon.path}'`}, type: '${icon.type}' } },
};

${early(plan) && `// Applies the saved ${multi ? 'theme' : 'language'} before the first paint, so the page never flashes in the default one.\nconst themeScript = \`${themeScript(plan)}\`;`}

export default function RootLayout({ children }${plan.T(': { children: ReactNode }')}) {
  return (
    <html lang="${plan.lang}" data-scroll-behavior="smooth"${early(plan) && ' suppressHydrationWarning'}>
      ${early(plan) && '<head>\n  <script dangerouslySetInnerHTML={{ __html: themeScript }} />\n</head>'}
      <body>
        ${multi ? `<ThemeProvider>\n  {children}${plan.menu ? '\n  <SiteNav />' : ''}\n  <ThemeSwitcher />\n</ThemeProvider>` : plan.menu ? '{children}\n<SiteNav />' : '{children}'}
        ${needsSite(plan) && '<SiteStart />'}
      </body>
    </html>
  );
}
`)
  for (const page of plan.pages) {
    const up = page.path ? '../../' : '../'
    add(`src/app/${page.path && page.path + '/'}page.${x}x`, t`
${ts && "import type { Metadata } from 'next';"}
import { ${page.path ? 'pageDescription, pageTitle' : 'project'} } from '${up}config/${page.path ? 'navigation' : 'project'}';
import { ${page.view} } from '${pagePath(page, up, '')}';

export const metadata${plan.T(': Metadata')} = {
  title: ${titleIn(page)},
  description: ${aboutIn(page)},
  ${social(page)}
};

export default function Page() {
  return <${page.view} />;
}
`)
  }
  if (plan.showcase)
    add(`src/app/library/page.${x}x`, t`
import { Library } from '../../views/Library';

export default function LibraryPage() {
  return <Library />;
}
`)
  if (plan.examples)
    add(`src/app/examples/page.${x}x`, t`
import { Examples } from '../../examples/Examples';

export default function ExamplesPage() {
  return <Examples />;
}
`)
  if (has('vitest')) {
    add(`vitest.config.m${x}`, t`
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
    setupFiles: ['./src/setup-tests.${x}'],
  },
});
`)
    reactTests(plan)
  }
  playwright(plan, 3000)

  if (has('eslint'))
    add('eslint.config.mjs', t`
import nextVitals from 'eslint-config-next/core-web-vitals';
${ts && "import nextTypescript from 'eslint-config-next/typescript';"}
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  ...nextVitals,
  ${ts && '...nextTypescript,'}
  // Library scripts are kept as they were designed.
  globalIgnores(['src/{templates,components}/*/*.js', 'src/library/{page,site}.js', '.next/**', 'out/**', 'coverage/**', 'next-env.d.ts'${has('playwright') && ", 'playwright-report/**', 'test-results/**'"}]),
]);
`)
  if (has('docker')) {
    plan.dockerPort = 3000
    dockerIgnore(plan, ['.next', ...(has('playwright') ? ['playwright-report', 'test-results'] : [])])
    add('Dockerfile', dockerBuild(plan) + t`

FROM ${CATALOG.nodeImage}
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
`.replace(/^/, '\n'))
  }
  commonFiles(plan, {
    port: 3000,
    ignore: ['/.next/', '/out/', 'next-env.d.ts'],
    structure: structureOf(plan, [['src/app', 'the pages, layout and global styles']]),
  })
}
