import type { LibraryItem, Plan, PlanBadge } from '../types.ts'
import type { IconRecord } from '../../lib/types.ts'
import { templateHtml, entities } from '../core/markup.ts'
import { json, jsString, t, xml } from '../core/text.ts'
import { badgeFile } from './badge.ts'
import { iconFiles } from './icons.ts'
import { logoFiles } from './logos.ts'
import { blockImports, composed, itemFiles, itemPath, LEAD, markOf, navigationFile, pagePath, showcase, structureOf, themeFiles, titleOf, viewFiles } from './library.ts'
import { commonFiles, dockerStatic, early, packageJson, playwright, themeScript } from './node.ts'
import { aboutOf, iconLink, label, metaTags, needsSite, publicFiles, word } from './site.ts'
import { itemDir, writeStyles } from './styles.ts'

const selector = (item: LibraryItem) => 'app-' + item.id

export default function generate(plan: Plan) {
  const { add, has, multi, menu, home, config, components, icons, badges } = plan
  plan.testCommand = 'ng test --no-watch'
  packageJson(plan, { dev: 'ng serve', build: 'ng build', preview: 'ng serve --configuration production', typecheck: 'ngc -p tsconfig.app.json --noEmit' })
  add('angular.json', json({
    $schema: './node_modules/@angular/cli/lib/config/schema.json',
    version: 1,
    cli: { packageManager: config.packageManager, analytics: false },
    newProjectRoot: 'projects',
    projects: {
      app: {
        projectType: 'application',
        root: '',
        sourceRoot: 'src',
        prefix: 'app',
        architect: {
          build: {
            builder: '@angular/build:application',
            options: { outputPath: 'dist', browser: 'src/main.ts', tsConfig: 'tsconfig.app.json', assets: [{ glob: '**/*', input: 'public' }], styles: ['src/styles.css'] },
            configurations: {
              production: { outputHashing: 'all' },
              development: { optimization: false, extractLicenses: false, sourceMap: true },
            },
            defaultConfiguration: 'production',
          },
          serve: {
            builder: '@angular/build:dev-server',
            configurations: { production: { buildTarget: 'app:build:production' }, development: { buildTarget: 'app:build:development' } },
            defaultConfiguration: 'development',
          },
          ...(has('vitest') && { test: { builder: '@angular/build:unit-test', options: { tsConfig: 'tsconfig.spec.json', buildTarget: 'app:build:development' } } }),
        },
      },
    },
  }))
  add('tsconfig.json', json({
    compileOnSave: false,
    compilerOptions: { strict: true, noImplicitOverride: true, noImplicitReturns: true, noFallthroughCasesInSwitch: true, skipLibCheck: true, isolatedModules: true, experimentalDecorators: true, importHelpers: true, allowJs: true, target: 'ES2022', module: 'preserve' },
    angularCompilerOptions: { strictInjectionParameters: true, strictInputAccessModifiers: true, strictTemplates: true },
    files: [],
    references: [{ path: './tsconfig.app.json' }, ...(has('vitest') ? [{ path: './tsconfig.spec.json' }] : [])],
  }))
  add('tsconfig.app.json', json({ extends: './tsconfig.json', compilerOptions: { outDir: './node_modules/.tmp/app', rootDir: './src', types: [] }, include: ['src/**/*.ts'], exclude: ['src/**/*.spec.ts'] }))
  if (has('vitest')) add('tsconfig.spec.json', json({ extends: './tsconfig.json', compilerOptions: { outDir: './node_modules/.tmp/spec', types: ['vitest/globals'] }, include: ['src/**/*.d.ts', 'src/**/*.spec.ts'] }))
  if (has('tailwind')) add('.postcssrc.json', json({ plugins: { '@tailwindcss/postcss': {} } }))
  publicFiles(plan, 'public/')
  add('src/index.html', t`
<!doctype html>
<html lang="${plan.lang}">
  <head>
    <meta charset="utf-8" />
    <title>${xml(config.name)}</title>
    <base href="/" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${xml(aboutOf(plan, home))}" />
    ${metaTags(plan, home)}
    ${iconLink(plan, '')}
    ${early(plan) && `<!-- Applies the saved ${multi ? 'theme' : 'language'} before the first paint. -->\n<script>\n  ${themeScript(plan)}\n</script>`}
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>
`)
  writeStyles(plan, 'src/styles.css')
  iconFiles(plan)
  badgeFile(plan)
  logoFiles(plan)
  themeFiles(plan)
  itemFiles(plan, (item: LibraryItem, dir: string, cls: string) => {
    add(`${dir}/${item.id}.html`, `<div class="${cls}">\n${templateHtml(item.html, 2)}\n</div>\n`)
    add(`${dir}/${item.component}.ts`, t`
import { Component, ViewEncapsulation } from '@angular/core';
${item.js && `import { runBehavior } from '../../library/run-behavior';\nimport { mount } from './${item.id}.behavior.js';`}

@Component({
  selector: '${selector(item)}',
  templateUrl: './${item.id}.html',
  styleUrls: ['../../library/base.css', './${item.id}.css'],
  // The styles limit themselves with @scope, and the script adds elements of its own.
  encapsulation: ViewEncapsulation.None,
  preserveWhitespaces: true,
  host: { style: 'display: contents' },
})
export class ${item.component} {
  ${item.js && 'constructor() {\n  runBehavior(mount);\n}'}
}
`)
  })
  if (plan.items.some((item) => item.js))
    add('src/library/run-behavior.ts', t`
import { afterNextRender, DestroyRef, ElementRef, inject } from '@angular/core';

// Runs the script of a library item on its element, and stops it when the component is destroyed.
export function runBehavior(mount: (element: HTMLElement) => () => void): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const destroyed = inject(DestroyRef);
  afterNextRender(() => {
    const element = host.nativeElement.firstElementChild;
    if (element instanceof HTMLElement) destroyed.onDestroy(mount(element));
  });
}
`)
  if (multi)
    add('src/components/ui/theme-switcher.ts', t`
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { isTheme, themes } from '../../themes/theme-config';
import { readTheme, setTheme, subscribe } from '../../themes/theme-store';

@Component({
  selector: 'app-theme-switcher',
  template: \`
    <label class="app theme-switcher">
      ${label(plan, 'theme')}
      <select class="input select" (change)="change($event)">
        @for (option of themes; track option.id) {
          <option [value]="option.id" [selected]="option.id === theme()">{{ option.name }}</option>
        }
      </select>
    </label>
  \`,
})
export class ThemeSwitcher {
  protected readonly themes = themes;
  protected readonly theme = signal(readTheme());

  constructor() {
    inject(DestroyRef).onDestroy(subscribe(() => this.theme.set(readTheme())));
  }

  protected change(event: Event): void {
    const { value } = event.target as HTMLSelectElement;
    if (isTheme(value)) setTheme(value);
  }
}
`)
  navigationFile(plan, { titles: false })
  if (menu)
    add('src/components/ui/site-nav.ts', t`
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { pages } from '../../config/navigation';

@Component({
  selector: 'app-site-nav',
  imports: [RouterLink, RouterLinkActive],
  template: \`
    <nav class="app site-nav" aria-label="${word(plan, 'pages')}">
      <ul>
        @for (page of pages; track page.path) {
          <li>
            <a [routerLink]="page.path" routerLinkActive ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">${plan.lingual ? plan.config.siteLanguages.map((lang) => `<span lang="${lang}">{{ page.names.${lang} }}</span>`).join('') : '{{ page.name }}'}</a>
          </li>
        }
      </ul>
    </nav>
  \`,
})
export class SiteNav {
  protected readonly pages = pages;
}
`)
  viewFiles(plan, '.html', (_, tags) => `<main class="page-blocks">\n  ${tags.replaceAll('\n', '\n  ')}\n</main>\n`, (c) => `<${selector(c)} />`)
  for (const page of composed(plan))
    add(`src/views/${page.view}.ts`, t`
import { Component } from '@angular/core';
${blockImports(page, (c) => `import { ${c.component} } from '${itemPath(c, '../', '')}';`)}

@Component({
  selector: 'app-${page.path || 'home'}-view',
  imports: [${page.blocks.map((c) => c.component).join(', ')}],
  templateUrl: './${page.view}.html',
})
export class ${page.view} {}
`)
  if (plan.showcase) {
    const used = [badges.length && 'Badge', icons.length && 'Icon', 'RouterLink', ...components.map((c) => c.component)].filter(Boolean)
    add('src/views/Library.html', showcase(plan, {
      home: '<a routerLink="/">Back to the page</a>',
      icon: (i: IconRecord) => `<app-icon name="${i.name}" />`,
      badge: (b: PlanBadge) => `<app-badge variant="${b.id}">${entities(b.text)}</app-badge>`,
      item: (c: LibraryItem) => `<${selector(c)} />`,
    }) + '\n')
    add('src/views/Library.ts', t`
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
${components.map((c) => `import { ${c.component} } from '${itemPath(c, '../', '')}';`).join('\n')}
${badges.length > 0 && "import { Badge } from '../components/ui/badge';"}
${icons.length > 0 && "import { Icon } from '../components/ui/icon';"}

@Component({
  selector: 'app-library',
  imports: [${used.join(', ')}],
  templateUrl: './Library.html',
})
export class Library {}
`)
  }
  add('src/app/routes.ts', t`
import { Routes } from '@angular/router';
import { ${home.view} } from '${pagePath(home, '../', '')}';

export const routes: Routes = [
  { path: '', ${menu && `title: ${jsString(titleOf(plan, home))}, `}component: ${home.view} },
  ${plan.pages.filter((page) => page.path).map((page) => `{ path: '${page.path}', title: ${jsString(titleOf(plan, page))}, loadComponent: () => import('${pagePath(page, '../', '')}').then((m) => m.${page.view}) },`).join('\n')}
  ${plan.showcase && "{ path: 'library', loadComponent: () => import('../views/Library').then((m) => m.Library) },"}
  { path: '**', redirectTo: '' },
];
`)
  const site = needsSite(plan)
  add('src/app/app.ts', t`
import { Component${(menu || site) && ', inject'} } from '@angular/core';
${menu && "import { Meta } from '@angular/platform-browser';"}
import { ${menu && 'NavigationEnd, '}${(menu || site) && 'Router, '}RouterOutlet } from '@angular/router';
${menu && "import { SiteNav } from '../components/ui/site-nav';"}
${multi && "import { ThemeSwitcher } from '../components/ui/theme-switcher';"}
${menu && "import { pages } from '../config/navigation';"}
${site && "import { startSite } from '../library/site.js';"}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet${menu && ', SiteNav'}${multi && ', ThemeSwitcher'}],
  template: \`<router-outlet />${menu && '<app-site-nav />'}${multi && '<app-theme-switcher />'}\`,
})
export class App {${(menu || site) ? `
  constructor() {
    const router = inject(Router);${menu ? `
    const meta = inject(Meta);
    router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const page = pages.find(({ path }) => path === event.urlAfterRedirects.replace(/[?#].*/, ''));
      if (page) meta.updateTag({ name: 'description', content: page.description });
    });` : ''}${site ? '\n    startSite((path: string) => router.navigateByUrl(path));' : ''}
  }
}` : '}'}
`)
  add('src/main.ts', t`
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/routes';

bootstrapApplication(App, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })),
  ],
}).catch((error) => console.error(error));
`)
  if (has('vitest'))
    add('src/app/app.spec.ts', t`
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './routes';

describe('App', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  it('renders the home page', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.querySelector('.${markOf(home)}')?.children.length).toBeGreaterThan(0);
  });
  ${plan.showcase && `
  it('renders the library page', async () => {
    const harness = await RouterTestingHarness.create('/library');
    expect(harness.routeNativeElement?.textContent).toContain('${LEAD}');
  });`}
});
`)
  if (has('eslint'))
    add('eslint.config.js', t`
import js from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // Library scripts and markup are kept as they were designed.
  globalIgnores(['dist', '.angular', 'src/{templates,components}/*/*.{js,html}', 'src/library/{page,site}.js'${has('playwright') && ", 'playwright-report', 'test-results'"}]),
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended, angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: { 'no-undef': 'off' },
  },
  { files: ['**/*.html'], extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility] },
]);
`)
  playwright(plan, 4200)
  dockerStatic(plan, 'dist/browser', { fallback: '/index.html' })
  plan.paths = { icon: '<app-icon name="ID" />', badge: '<app-badge variant="ID">TEXT</app-badge>', item: itemDir(plan.items[0]) }
  commonFiles(plan, { port: 4200, ignore: ['/.angular/'], structure: structureOf(plan, [['src/app', 'the root component, its routes and tests']]) })
}
