import type { Plan } from '../types.ts'
import { present, t } from '../core/text.ts'
import { commonFiles, hasExamples, packageJson, viteFiles, viteHtml, VITE_URL } from './node.ts'
import { reactFiles, reactTests } from './react.ts'
import { needsSite, word } from './site.ts'
import { pagePath, pageViews, structureOf } from './library.ts'
import { writeStyles } from './styles.ts'

export default function generate(plan: Plan) {
  const { add, has, ts, x, multi } = plan
  plan.examples = hasExamples(plan)
  const router = has('react-router')
  packageJson(plan, {
    dev: 'vite',
    build: ts ? 'tsc -b && vite build' : 'vite build',
    preview: 'vite preview',
    ...(ts && { typecheck: 'tsc -b' }),
  })
  viteHtml(plan, 'root', `/src/main.${x}x`)
  viteFiles(plan, {
    imports: "import react from '@vitejs/plugin-react';",
    call: 'react()',
    setup: `./src/setup-tests.${x}`,
  })
  if (ts)
    add('tsconfig.app.json', t`
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "types": ["vite/client"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "jsx": "react-jsx",
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noEmit": true
  },
  "include": ["src"]
}
`)
  writeStyles(plan, 'src/index.css')
  reactFiles(plan, { tasksUrl: VITE_URL })

  const wrappers = present([multi && 'ThemeProvider', router && 'BrowserRouter'])
  const tree = ['StrictMode', ...wrappers].reduceRight((inner: string, w) => `<${w}>\n${inner.replace(/^/gm, '  ')}\n</${w}>`, '<App />').replace('<BrowserRouter>', has('github-pages') ? '<BrowserRouter basename={import.meta.env.BASE_URL}>' : '<BrowserRouter>')
  add(`src/main.${x}x`, t`
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
${router && "import { BrowserRouter } from 'react-router';"}
import './index.css';
import { App } from './App';
${multi && "import { ThemeProvider } from './themes/ThemeProvider';"}

createRoot(document.getElementById('root')${ts && '!'}).render(
  ${tree},
);
`)
  const { home, menu, showcase } = plan
  const site = needsSite(plan)
  const extra = present([showcase && ['library', 'Library'], plan.examples && ['examples', 'Examples']])
  const routes = [...plan.pages.filter((page) => page.path).map((page) => [page.path, page.view]), ...extra]
  const imports = t`
${(menu || site) && "import { useEffect } from 'react';"}
${router && `import { Link, Route, Routes${menu ? ', useLocation' : ''}${site ? ', useNavigate' : ''}${menu ? ', useNavigationType' : ''} } from 'react-router';`}
${menu && "import { SiteNav } from './components/ui/SiteNav';"}
${multi && "import { ThemeSwitcher } from './components/ui/ThemeSwitcher';"}
${menu && "import { pageDescription, pageTitle } from './config/navigation';"}
${plan.examples && "import { Examples } from './examples/Examples';"}
${pageViews(plan).map((page) => `import { ${page.view} } from '${pagePath(page, './', '')}';`).join('\n')}
${site && "import { startSite } from './library/site.js';"}
${showcase && "import { Library } from './views/Library';"}
`
  const around = (content: string) => (multi || menu ? `<>\n  ${content.replaceAll('\n', '\n  ')}${menu ? '\n  <SiteNav />' : ''}${multi ? '\n  <ThemeSwitcher />' : ''}\n</>` : content)
  add(`src/App.${x}x`, router
    ? t`
${imports}

export function App() {
  ${menu && 'usePageChange();'}
  ${site && 'const navigate = useNavigate();\nuseEffect(() => startSite((path) => navigate(path)), [navigate]);'}
  return (
    ${around(`<Routes>
  <Route index element={<${home.view} />} />
${routes.map(([path, name]) => `  <Route path="${path}" element={<${name} />} />\n`).join('')}  <Route path="*" element={<NotFound />} />
</Routes>`)}
  );
}

${menu && `// A new page has its own title and starts at the top. The back button keeps the position.
function usePageChange() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    document.title = pageTitle(pathname);
    document.querySelector('meta[name="description"]')?.setAttribute('content', pageDescription(pathname));
    if (type !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, type]);
}`}

function NotFound() {
  return (
    <main className="app wrap">
      <h1>${word(plan, 'missing')}</h1>
      <Link to="/">${word(plan, 'back')}</Link>
    </main>
  );
}
`
    : t`
${imports}

${extra.length > 0 && `function Page() {
  const path = window.location.pathname.slice(import.meta.env.BASE_URL.length);
  ${extra.map(([path, name]) => `if (path === '${path}') return <${name} />;`).join('\n  ')}
  return <${home.view} />;
}`}

export function App() {
  ${site && 'useEffect(() => startSite(), []);'}
  return (
    ${around(extra.length ? '<Page />' : `<${home.view} />`)}
  );
}
`)
  reactTests(plan)

  if (has('eslint'))
    add('eslint.config.js', t`
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
${ts && "import tseslint from 'typescript-eslint';"}

export default defineConfig([
  // Library scripts are kept as they were designed.
  globalIgnores(['dist', 'coverage', 'src/{templates,components}/*/*.js', 'src/library/{page,site}.js'${has('playwright') && ", 'playwright-report', 'test-results'"}]),
  {
    files: ['**/*.${ts ? '{ts,tsx}' : '{js,jsx}'}'],
    extends: [
      js.configs.recommended,
      ${ts && 'tseslint.configs.recommended,'}
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      ${!ts && 'parserOptions: { ecmaFeatures: { jsx: true } },'}
    },
  },
]);
`)
  commonFiles(plan, { port: 5173, structure: structureOf(plan, [[`src/App.${x}x`, 'the root component' + (router ? ' and its routes' : '')]]) })
}
