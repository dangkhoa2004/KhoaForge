// Components shared by React + Vite and Next.js.
import type { LibraryItem, Plan } from '../types.ts'
import { jsx } from '../core/markup.ts'
import { t } from '../core/text.ts'
import { badgeFile } from './badge.ts'
import { iconFiles } from './icons.ts'
import { logoFiles } from './logos.ts'
import { blockImports, itemFiles, itemPath, markOf, navigationFile, pagePath, showcase, TAGS, themeFiles, viewFiles } from './library.ts'
import { hasTasks, projectModule, tasks } from './node.ts'
import { label, needsSite, word } from './site.ts'

export function reactFiles(plan: Plan, { tasksUrl }: { tasksUrl: string }) {
  const { add, ts, T, x, multi } = plan
  const next = plan.config.framework === 'nextjs'
  const client = next ? "'use client';\n" : ''
  projectModule(plan)
  iconFiles(plan)
  badgeFile(plan)
  logoFiles(plan)
  themeFiles(plan)
  navigationFile(plan)
  const names = plan.lingual ? `{Object.entries(names).map(([lang, text]) => (
  <span lang={lang} key={lang}>
    {text}
  </span>
))}` : '{name}'
  const entry = plan.lingual ? '{ path, names }' : '{ path, name }'
  if (next && needsSite(plan))
    add(`src/components/ui/SiteStart.${x}x`, t`
'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { startSite } from '../../library/site.js';

export function SiteStart() {
  const router = useRouter();
  useEffect(() => startSite((path) => router.push(path)), [router]);
  return null;
}
`)
  if (plan.menu)
    add(`src/components/ui/SiteNav.${x}x`, next
      ? t`
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { pages } from '../../config/navigation';

export function SiteNav() {
  const current = usePathname();
  return (
    <nav className="app site-nav" aria-label="${word(plan, 'pages')}">
      <ul>
        {pages.map((${entry}) => (
          <li key={path}>
            <Link href={path} aria-current={path === current ? 'page' : undefined}>
              ${names}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
`
      : t`
import { NavLink } from 'react-router';
import { pages } from '../../config/navigation';

export function SiteNav() {
  return (
    <nav className="app site-nav" aria-label="${word(plan, 'pages')}">
      <ul>
        {pages.map((${entry}) => (
          <li key={path}>
            <NavLink to={path} end>
              ${names}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
`)
  viewFiles(plan, `.${x}x`, (page, tags) => t`
${blockImports(page, (c) => `import { ${c.component} } from '${itemPath(c, '../', '')}';`)}

export function ${page.view}() {
  return (
    <main className="page-blocks">
      ${tags}
    </main>
  );
}
`)
  if (multi) {
    add(`src/themes/use-theme.${x}`, t`
import { createContext, useContext } from 'react';
import { defaultTheme${ts && ', type ThemeId'} } from './theme-config';

${ts && 'interface ThemeContextValue {\n  theme: ThemeId;\n  setTheme: (theme: ThemeId) => void;\n}'}

export const ThemeContext = createContext${T('<ThemeContextValue>')}({ theme: defaultTheme, setTheme: () => {} });

export const useTheme = () => useContext(ThemeContext);
`)
    add(`src/themes/ThemeProvider.${x}x`, t`
${client}
import { ${ts && 'type ReactNode, '}useMemo, useSyncExternalStore } from 'react';
import { defaultTheme } from './theme-config';
import { readTheme, setTheme, subscribe } from './theme-store';
import { ThemeContext } from './use-theme';

export function ThemeProvider({ children }${T(': { children: ReactNode }')}) {
  // The last argument is what the server renders, before the saved theme is known.
  const theme = useSyncExternalStore(subscribe, readTheme, () => defaultTheme);
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}
`)
    add(`src/components/ui/ThemeSwitcher.${x}x`, t`
${client}
import { isTheme, themes } from '../../themes/theme-config';
import { useTheme } from '../../themes/use-theme';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <label className="app theme-switcher">
      ${label(plan, 'theme')}
      <select
        className="input select"
        value={theme}
        onChange={(event) => {
          if (isTheme(event.target.value)) setTheme(event.target.value);
        }}
      >
        {themes.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
`)
  }

  if (plan.items.some((item) => item.js))
    add(`src/library/use-behavior.${x}`, t`
import { useEffect, useRef } from 'react';

// Runs the script of a library item on its element, and stops it when the component unmounts.
export function useBehavior(mount${T(': (element: HTMLElement) => () => void')}) {
  const root = useRef${T('<HTMLDivElement>')}(null);
  useEffect(() => (root.current ? mount(root.current) : undefined), [mount]);
  return root;
}
`)
  itemFiles(plan, (item: LibraryItem, dir: string, cls: string) => {
    const { code, usesStyleType } = jsx(item.html, { ts, depth: 0 })
    add(`${dir}/${item.component}.${x}x`, t`
${client}
${usesStyleType && "import type { CSSProperties } from 'react';"}
import '../../library/base.css';
import './${item.id}.css';
${item.js && `import { useBehavior } from '../../library/use-behavior';\nimport { mount } from './${item.id}.behavior.js';`}

export function ${item.component}() {
  ${item.js && 'const root = useBehavior(mount);'}
  return (
    <div ${item.js && 'ref={root} '}className="${cls}">
      ${code}
    </div>
  );
}
`)
  })
  if (plan.showcase) {
    const router = plan.has('react-router')
    add(`src/views/Library.${x}x`, t`
${next && "import Link from 'next/link';"}
${router && "import { Link } from 'react-router';"}
${plan.badges.length > 0 && "import { Badge } from '../components/ui/Badge';"}
${plan.icons.length > 0 && "import { Icon } from '../components/ui/Icon';"}
${plan.components.map((c) => `import { ${c.component} } from '${itemPath(c, '../', '')}';`).join('\n')}

export function Library() {
  return (
    ${showcase(plan, { ...TAGS, cls: 'className', home: next || router ? `<Link ${next ? 'href' : 'to'}="/">Back to the page</Link>` : '<a href={import.meta.env.BASE_URL}>Back to the page</a>' })}
  );
}
`)
  }
  if (plan.examples) reactExamples(plan, { client, tasksUrl })
}

function reactExamples(plan: Plan, { client, tasksUrl }: { client: string; tasksUrl: string }) {
  const { has, add, ts, T, x } = plan
  const next = plan.config.framework === 'nextjs'
  const cards: string[] = []
  const card = (name: string, content: string) => {
    cards.push(name)
    add(`src/examples/${name}.${x}x`, content)
  }
  if (has('motion'))
    card('MotionExample', t`
${client}
import { motion, MotionConfig } from 'motion/react';

export function MotionExample() {
  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        className="card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -4 }}
      >
        <h2>Motion</h2>
        <p>This card fades in and rises when you point at it.</p>
      </motion.section>
    </MotionConfig>
  );
}
`)
  if (has('radix'))
    card('DialogExample', t`
${client}
import { Dialog } from 'radix-ui';

export function DialogExample() {
  return (
    <section className="card">
      <h2>Radix UI</h2>
      <Dialog.Root>
        <Dialog.Trigger className="button">Open dialog</Dialog.Trigger>
        <Dialog.Portal>
          <div className="app">
            <Dialog.Overlay className="overlay" />
            <Dialog.Content className="card dialog">
              <Dialog.Title>Accessible by default</Dialog.Title>
              <Dialog.Description>Focus stays inside and Escape closes it.</Dialog.Description>
              <Dialog.Close className="button secondary">Close</Dialog.Close>
            </Dialog.Content>
          </div>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
`)
  if (has('zustand', 'redux')) {
    const redux = has('redux')
    if (redux)
      add(`src/examples/store.${x}`, t`
import { configureStore, createSlice } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';

const counter = createSlice({
  name: 'counter',
  initialState: { count: 0 },
  reducers: {
    increment(state) {
      state.count += 1;
    },
    decrement(state) {
      state.count -= 1;
    },
  },
});

export const { increment, decrement } = counter.actions;
export const store = configureStore({ reducer: { counter: counter.reducer } });

${ts ? `type RootState = ReturnType<typeof store.getState>;
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();` : 'export const useAppDispatch = useDispatch;\nexport const useAppSelector = useSelector;'}
`)
    else
      add(`src/examples/store.${x}`, t`
import { create } from 'zustand';

${ts && 'interface CounterState {\n  count: number;\n  increment: () => void;\n  decrement: () => void;\n}'}

export const useCounter = create${T('<CounterState>()')}((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
  decrement: () => set((state) => ({ count: state.count - 1 })),
}));
`)
    card('CounterExample', t`
${client}
${redux ? "import { Provider } from 'react-redux';\nimport { decrement, increment, store, useAppDispatch, useAppSelector } from './store';" : "import { useCounter } from './store';"}

${redux && `// Move the provider to the root of the app once more than this example reads the store.
export function CounterExample() {
  return (
    <Provider store={store}>
      <Counter />
    </Provider>
  );
}`}

${redux ? 'function Counter() {' : 'export function CounterExample() {'}
  ${redux ? 'const count = useAppSelector((state) => state.counter.count);\nconst dispatch = useAppDispatch();' : 'const { count, increment, decrement } = useCounter();'}
  return (
    <section className="card">
      <h2>${redux ? 'Redux Toolkit' : 'Zustand'}</h2>
      <div className="counter">
        <button className="button secondary" type="button" aria-label="Decrease" onClick={${redux ? '() => dispatch(decrement())' : 'decrement'}}>
          −
        </button>
        <output>{count}</output>
        <button className="button secondary" type="button" aria-label="Increase" onClick={${redux ? '() => dispatch(increment())' : 'increment'}}>
          +
        </button>
      </div>
    </section>
  );
}
`)
  }
  if (hasTasks(plan)) {
    tasks(plan, tasksUrl)
    const query = has('tanstack-query')
    card('TasksExample', t`
${client}
${query ? "import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';\nimport { useState } from 'react';" : "import { useEffect, useState } from 'react';"}
import { fetchTasks${ts && !query && ', type Task'} } from './tasks';

${query && `// Move the provider to the root of the app once more than this example loads data.
export function TasksExample() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Tasks />
    </QueryClientProvider>
  );
}`}

${query ? 'function Tasks() {' : 'export function TasksExample() {'}
  ${query ? "const { data: tasks, error } = useQuery({ queryKey: ['tasks'], queryFn: fetchTasks });" : `const [tasks, setTasks] = useState${T('<Task[]>')}();
const [error, setError] = useState(false);

useEffect(() => {
  let active = true;
  fetchTasks()
    .then((result) => active && setTasks(result))
    .catch(() => active && setError(true));
  return () => {
    active = false;
  };
}, []);`}

  return (
    <section className="card">
      <h2>Tasks</h2>
      {error && <p role="alert">The tasks could not be loaded.</p>}
      {!error && !tasks && <p>Loading…</p>}
      <ul>
        {tasks?.map((task) => (
          <li key={task.id}>
            {task.title}
            {task.done && ' (done)'}
          </li>
        ))}
      </ul>
    </section>
  );
}
`)
  }
  if (has('react-hook-form')) {
    const zod = has('zod')
    card('ContactExample', t`
${client}
${zod && "import { zodResolver } from '@hookform/resolvers/zod';"}
import { useForm } from 'react-hook-form';
${zod && "import { z } from 'zod';"}

${zod
    ? `const schema = z.object({
  email: z.email('Enter an email address.'),
  message: z.string().min(10, 'Write at least 10 characters.'),
});`
    : ts && 'interface Contact {\n  email: string;\n  message: string;\n}'}

export function ContactExample() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitSuccessful },
  } = useForm${T(zod ? '<z.infer<typeof schema>>' : '<Contact>')}(${zod ? "{ resolver: zodResolver(schema), defaultValues: { email: '', message: '' } }" : "{ defaultValues: { email: '', message: '' } }"});

  return (
    <section className="card">
      <h2>React Hook Form</h2>
      {/* Replace the empty function with a call to your own service. */}
      <form className="stack" noValidate onSubmit={handleSubmit(() => {})}>
        <label>
          Email
          <input
            className="input"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby="contact-email-error"
            {...register('email'${!zod && ", { required: 'Enter an email address.' }"})}
          />
        </label>
        <p className="error" id="contact-email-error" role="alert">
          {errors.email?.message}
        </p>
        <label>
          Message
          <textarea
            className="input"
            rows={3}
            aria-invalid={!!errors.message}
            aria-describedby="contact-message-error"
            {...register('message'${!zod && ", { minLength: { value: 10, message: 'Write at least 10 characters.' }, required: 'Write a message.' }"})}
          />
        </label>
        <p className="error" id="contact-message-error" role="alert">
          {errors.message?.message}
        </p>
        <button className="button" type="submit">
          Send
        </button>
        <p role="status">{isSubmitSuccessful && 'The message is valid. Nothing was sent.'}</p>
      </form>
    </section>
  );
}
`)
  }
  const router = has('react-router')
  const link = next || router
  add(`src/examples/Examples.${x}x`, t`
${next && "import Link from 'next/link';"}
${router && "import { Link } from 'react-router';"}
${cards.map((name) => `import { ${name} } from './${name}';`).join('\n')}

export function Examples() {
  return (
    <main className="app wrap">
      <h1>Examples</h1>
      <p className="lead">Working samples of the selected libraries. Delete this folder when you are done.</p>
      ${link ? `<Link ${next ? 'href' : 'to'}="/">Back to the page</Link>` : '<a href={import.meta.env.BASE_URL}>Back to the page</a>'}
      <div className="examples">
        ${cards.map((name) => `<${name} />`).join('\n')}
      </div>
    </main>
  );
}
`)
}

// ----- Tests -----
export function reactTests(plan: Plan) {
  if (!plan.has('vitest')) return
  const { add, x, multi, themes, defaultTheme, home } = plan
  const other = themes.find((theme) => theme !== defaultTheme)
  add(`src/setup-tests.${x}`, t`
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);
`)
  add(`src/project.test.${x}x`, t`
import { ${multi && 'fireEvent, '}render${multi && ', screen'} } from '@testing-library/react';
import { expect, test } from 'vitest';
${multi && "import { ThemeSwitcher } from './components/ui/ThemeSwitcher';"}
import { ${home.view} } from '${pagePath(home, './', '')}';
${multi && "import { ThemeProvider } from './themes/ThemeProvider';"}
${plan.showcase && !plan.has('react-router') && "import { Library } from './views/Library';"}

test('renders the home page', () => {
  const { container } = render(<${home.view} />);
  expect(container.querySelector('.${markOf(home)}')).not.toBeEmptyDOMElement();
});

${plan.showcase && !plan.has('react-router') && `test('renders the library page', () => {
  const { getByRole } = render(<Library />);
  expect(getByRole('heading', { level: 1, name: 'Library' })).toBeVisible();
});`}

${multi && `test('switches the theme', () => {
  render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  );
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '${other?.id}' } });
  expect(document.documentElement).toHaveAttribute('data-theme', '${other?.id}');
  expect(screen.getByRole('combobox')).toHaveValue('${other?.id}');
});`}
`)
}
