import type { LibraryItem, Plan, PlanPage, StructureEntry, Token } from '../types.ts'
import { ACTIONS, FLUTTER } from '../catalog/versions.ts'
import { itemClass } from '../core/library.ts'
import { present, t, xml } from '../core/text.ts'
import { svgAttributes } from './icons.ts'
import { LEAD, webFiles } from './library.ts'
import { describe, early, plainReadme, plainWorkflow, storageKey, themeScript } from './node.ts'
import { aboutOf, deployFiles, iconLink, LANGUAGE_NAMES, languageKey, metaTags, publicFiles, word } from './site.ts'
import { itemDir } from './styles.ts'

const string = (value: string) => "'" + String(value).replace(/['\\$]/g, '\\$&').replace(/\n/g, '\\n') + "'"
const color = (hex: string) => `Color(0xff${hex.slice(1).toLowerCase()})`
const COLORS: Token[] = ['canvas', 'card', 'soft', 'text', 'muted', 'accent', 'on-accent', 'line', 'success', 'warning', 'error', 'info']
const camel = (name: string) => name.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase())

export default function generate(plan: Plan) {
  const { add, multi, menu, config, pages, components, items, icons, badges, themes, defaultTheme } = plan
  const dart = config.name.replaceAll('-', '_').replace(/^(?=\d)/, 'app_')
  const { lingual, linked } = plan
  const sheets = webFiles(plan, 'web/')
  // One name, or the names by language.
  const named = (list: PlanPage['names']) => (lingual ? `inLanguage(${string(list[0][1])}, ${string(list[1][1])})` : string(list[0][1]))
  const switchers = [lingual && 'LanguageSwitcher()', multi && 'ThemeSwitcher()'].filter(Boolean) as string[]
  add('pubspec.yaml', t`
name: ${/^(test|flutter|web|dart|assert|class|if|in|is|new|null|this|true|false|var|void|with)$/.test(dart) ? dart + '_app' : dart}
description: ${JSON.stringify(describe(plan))}
publish_to: none
version: ${config.projectVersion}

environment:
  sdk: ${FLUTTER.dart}

dependencies:
  flutter:
    sdk: flutter
  ${icons.length > 0 && `flutter_svg: ${FLUTTER.svg}`}
  material_ui: ${FLUTTER.material}
  web: ${FLUTTER.web}

dev_dependencies:
  flutter_lints: ${FLUTTER.lints}
  flutter_test:
    sdk: flutter

flutter:
  uses-material-design: true
`)
  add('analysis_options.yaml', 'include: package:flutter_lints/flutter.yaml\n')
  add('lib/main.dart', t`
import 'package:material_ui/material_ui.dart';

${!menu && "import 'home_page.dart';"}
${plan.showcase && "import 'library_page.dart';"}
${menu && "import 'site_page.dart';"}
import 'site_theme.dart';
${multi && "import 'theme_switcher.dart';"}

void main() => runApp(const SiteApp());

class SiteApp extends StatelessWidget {
  const SiteApp({super.key});

  @override
  Widget build(BuildContext context) {
    ${multi ? `return ValueListenableBuilder(
      valueListenable: currentTheme,
      builder: (context, theme, _) => _app(theme),
    );
  }

  Widget _app(SiteTheme theme) {
    return` : 'return'} MaterialApp(
      title: ${string(config.name)},
      debugShowCheckedModeBanner: false,
      theme: ${multi ? 'theme' : 'siteThemes.first'}.data,
      routes: {
        ${menu ? 'for (final page in sitePages) page.route: (_) => SitePage(page),' : "'/': (_) => const HomePage(),"}
        ${plan.showcase && "'/library': (_) => const LibraryPage(),"}
      },
    );
  }
}
`)
  add('lib/site_theme.dart', t`
import 'package:material_ui/material_ui.dart';

/// The colours of one theme. web/css/themes.css holds the same values for the library items.
class SiteTheme {
  const SiteTheme({
    required this.id,
    required this.name,
    required this.brightness,
    ${COLORS.map((k) => `required this.${camel(k)},`).join('\n')}
  });

  final String id;
  final String name;
  final Brightness brightness;
  ${COLORS.map((k) => `final Color ${camel(k)};`).join('\n')}

  ThemeData get data => ThemeData(
    brightness: brightness,
    scaffoldBackgroundColor: canvas,
    dividerColor: line,
    extensions: [SiteColors(this)],
    colorScheme: ColorScheme.fromSeed(seedColor: accent, brightness: brightness).copyWith(
      primary: accent,
      onPrimary: onAccent,
      surface: card,
      onSurface: text,
      onSurfaceVariant: muted,
      error: error,
    ),
  );
}

/// Makes the colours available with \`SiteColors.of(context)\`.
class SiteColors extends ThemeExtension<SiteColors> {
  const SiteColors(this.theme);

  final SiteTheme theme;

  static SiteTheme of(BuildContext context) => Theme.of(context).extension<SiteColors>()!.theme;

  @override
  SiteColors copyWith() => this;

  @override
  SiteColors lerp(SiteColors? other, double t) => t < 0.5 ? this : other ?? this;
}

/// The first theme is the default.
const siteThemes = [
  ${[defaultTheme, ...themes.filter((x) => x !== defaultTheme)].map((x) => `SiteTheme(\n  id: '${x.id}',\n  name: ${string(x.name)},\n  brightness: Brightness.${x.scheme},\n${COLORS.map((k) => `  ${camel(k)}: ${color(x.colors[k])},`).join('\n')}\n),`).join('\n')}
];
`)
  if (multi)
    add('lib/theme_switcher.dart', t`
import 'package:material_ui/material_ui.dart';
import 'package:web/web.dart' as web;

${lingual && "import 'site_language.dart';"}
import 'site_theme.dart';

const _key = '${storageKey(plan)}';

/// The chosen theme. The library items read the same entry of the local storage.
final currentTheme = ValueNotifier<SiteTheme>(_saved());

SiteTheme _saved() {
  String? id;
  try {
    id = web.window.localStorage.getItem(_key);
  } catch (_) {
    // Storage can be blocked. The default theme applies then.
  }
  return siteThemes.firstWhere((theme) => theme.id == id, orElse: () => siteThemes.first);
}

void setTheme(SiteTheme theme) {
  currentTheme.value = theme;
  try {
    web.window.localStorage.setItem(_key, theme.id);
  } catch (_) {
    // The theme still applies to this visit.
  }
}

class ThemeSwitcher extends StatelessWidget {
  const ThemeSwitcher({super.key});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: ${lingual ? `inLanguage(${config.siteLanguages[0] === 'en' ? "'Theme', 'Giao diện'" : "'Giao diện', 'Theme'"})` : string(word(plan, 'theme'))},
      child: DropdownButton<SiteTheme>(
        value: currentTheme.value,
        onChanged: (theme) => setTheme(theme!),
        items: [
          for (final theme in siteThemes) DropdownMenuItem(value: theme, child: Text(theme.name)),
        ],
      ),
    );
  }
}
`)
  if (lingual) {
    const [first, second] = config.siteLanguages
    add('lib/site_language.dart', t`
import 'package:material_ui/material_ui.dart';
import 'package:web/web.dart' as web;

const _key = '${languageKey(plan)}';

/// The language of the visitor. The library items read the same entry of the local storage.
final String siteLanguage = _saved();

String _saved() {
  try {
    if (web.window.localStorage.getItem(_key) == '${second}') return '${second}';
  } catch (_) {
    // Storage can be blocked. The main language applies then.
  }
  return '${first}';
}

/// Picks the text for the visitor. The first one is in the main language.
String inLanguage(String main, String other) => siteLanguage == '${first}' ? main : other;

class LanguageSwitcher extends StatelessWidget {
  const LanguageSwitcher({super.key});

  @override
  Widget build(BuildContext context) {
    return TextButton(
      onPressed: () {
        try {
          web.window.localStorage.setItem(_key, inLanguage('${second}', '${first}'));
        } catch (_) {
          // The language stays as it is.
        }
        web.window.location.reload();
      },
      child: Text(inLanguage('${LANGUAGE_NAMES[second]}', '${LANGUAGE_NAMES[first]}')),
    );
  }
}
`)
  }
  add('lib/library_item.dart', t`
import 'package:flutter/widgets.dart';
import 'package:web/web.dart' as web;

/// Shows a library item, which is a small web page of its own below web/.
class LibraryItem extends StatelessWidget {
  const LibraryItem({super.key, required this.path, required this.name});

  final String path;
  final String name;

  @override
  Widget build(BuildContext context) {
    return HtmlElementView.fromTagName(
      key: ValueKey(path),
      tagName: 'iframe',
      onElementCreated: (element) {
        (element as web.HTMLIFrameElement)
          ..src = path
          ..title = name
          ..style.border = '0'
          ..style.width = '100%'
          ..style.height = '100%';
      },
    );
  }
}
`)
  const pathOf = (page: PlanPage) => (page.template ? `${itemDir(page.template).slice(4)}/index.html` : `pages/${page.path || 'home'}.html`)
  if (menu)
    add('lib/site_page.dart', t`
import 'package:material_ui/material_ui.dart';

import 'library_item.dart';
${lingual && "import 'site_language.dart';"}
import 'site_theme.dart';
${multi && "import 'theme_switcher.dart';"}

typedef SitePageInfo = ({String route, String name, String path});

/// The menu shows these pages in this order. A path is a file below web/.
${lingual ? 'final' : 'const'} List<SitePageInfo> sitePages = [
  ${pages.map((page) => `(route: '/${page.path}', name: ${named(page.names)}, path: '${pathOf(page)}'),`).join('\n')}
];

class SitePage extends StatelessWidget {
  const SitePage(this.page, {super.key});

  final SitePageInfo page;

  @override
  Widget build(BuildContext context) {
    return Title(
      title: page.route == '/' ? ${string(config.name)} : '\${page.name} · ${config.name}',
      color: SiteColors.of(context).accent,
      child: Scaffold(
        bottomNavigationBar: _SiteBar(page),
        body: SizedBox.expand(
          child: LibraryItem(path: page.path, name: page.name),
        ),
      ),
    );
  }
}

class _SiteBar extends StatelessWidget {
  const _SiteBar(this.current);

  final SitePageInfo current;

  @override
  Widget build(BuildContext context) {
    final colors = SiteColors.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final page in sitePages)
                    Semantics(
                      selected: page == current,
                      child: TextButton(
                        style: TextButton.styleFrom(foregroundColor: page == current ? colors.text : colors.muted),
                        onPressed: page == current ? () {} : () => Navigator.of(context).pushReplacementNamed(page.route),
                        child: Text(page.name),
                      ),
                    ),
                ],
              ),
            ),
          ),
          ${switchers.map((x) => `const ${x},`).join('\n')}
        ],
      ),
    );
  }
}
`)
  else
    add('lib/home_page.dart', t`
import 'package:material_ui/material_ui.dart';

import 'library_item.dart';
${lingual && "import 'site_language.dart';"}
${multi && "import 'theme_switcher.dart';"}

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      ${switchers.length > 0 && `bottomNavigationBar: Padding(\n  padding: EdgeInsets.symmetric(horizontal: 16),\n  child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [${switchers.join(', ')}]),\n),`}
      body: SizedBox.expand(
        child: LibraryItem(path: '${pathOf(plan.home)}', name: ${string(plan.home.template?.name ?? plan.home.name)}),
      ),
    );
  }
}
`)
  if (plan.showcase)
    add('lib/library_page.dart', t`
import 'package:material_ui/material_ui.dart';

${badges.length > 0 && "import 'site_badge.dart';"}
${icons.length > 0 && "import 'site_icon.dart';"}
${components.length > 0 && "import 'library_item.dart';"}
${multi && "import 'theme_switcher.dart';"}

class LibraryPage extends StatelessWidget {
  const LibraryPage({super.key});

  ${components.length > 0 && `static const _components = [\n  ${components.map((c) => `('${itemDir(c).slice(4)}/index.html', ${string(c.name)}),`).join('\n  ')}\n];`}
  ${plan.logos.length > 0 && `static const _logos = [\n  ${plan.logos.map((l) => `(${string(l.url)}, ${string(l.name)}),`).join('\n  ')}\n];`}

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Library')${multi && ', actions: const [ThemeSwitcher(), SizedBox(width: 16)]'}),
      body: CustomScrollView(
        slivers: [
          const SliverPadding(
            padding: EdgeInsets.all(24),
            sliver: SliverToBoxAdapter(child: Text(${string(LEAD)})),
          ),
          ${icons.length > 0 && `SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
            sliver: SliverToBoxAdapter(child: Text('Icons', style: text.headlineSmall)),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            sliver: SliverGrid.builder(
              gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 120, mainAxisExtent: 88),
              itemCount: siteIcons.length,
              itemBuilder: (context, index) {
                final name = siteIcons.keys.elementAt(index);
                return Column(children: [SiteIcon(name), const SizedBox(height: 8), Text(name)]);
              },
            ),
          ),`}
          ${badges.length > 0 && `SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
            sliver: SliverToBoxAdapter(child: Text('Badges', style: text.headlineSmall)),
          ),
          const SliverPadding(
            padding: EdgeInsets.symmetric(horizontal: 24),
            sliver: SliverToBoxAdapter(
              child: Wrap(
                spacing: 12,
                runSpacing: 12,
                children: [
                  ${badges.map((b) => `SiteBadge('${b.id}', ${string(b.text)}),`).join('\n                  ')}
                ],
              ),
            ),
          ),`}
          ${plan.logos.length > 0 && `SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
            sliver: SliverToBoxAdapter(child: Text('Logos', style: text.headlineSmall)),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            sliver: SliverGrid.builder(
              gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 140, mainAxisExtent: 96),
              itemCount: _logos.length,
              itemBuilder: (context, index) {
                final (url, name) = _logos[index];
                return Column(children: [Image.network(url, height: 40, fit: BoxFit.contain), const SizedBox(height: 8), Text(name, overflow: TextOverflow.ellipsis)]);
              },
            ),
          ),`}
          ${components.length > 0 && `SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
            sliver: SliverToBoxAdapter(child: Text('Components', style: text.headlineSmall)),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            sliver: SliverList.builder(
              itemCount: _components.length,
              itemBuilder: (context, index) {
                final (path, name) = _components[index];
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: text.titleMedium),
                    const SizedBox(height: 8),
                    SizedBox(height: 480, child: LibraryItem(path: path, name: name)),
                    const SizedBox(height: 24),
                  ],
                );
              },
            ),
          ),`}
        ],
      ),
    );
  }
}
`)
  if (icons.length)
    add('lib/site_icon.dart', t`
import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

/// Icons from the KhoaForge library, MIT License. Drawn on a grid of 24 by 24.
const siteIcons = {
  ${icons.map((i) => `'${i.name}': ${string(i.path)},`).join('\n')}
};

class SiteIcon extends StatelessWidget {
  const SiteIcon(this.name, {super.key, this.size = ${config.iconSize}, this.color});

  final String name;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return SvgPicture.string(
      '<svg ${svgAttributes.replace(' aria-hidden="true"', '').replace('stroke-width="2"', `stroke-width="${config.iconStroke}"`).replace('currentColor', '#000')}><path d="\${siteIcons[name]!}"/></svg>',
      width: size,
      height: size,
      excludeFromSemantics: true,
      colorFilter: ColorFilter.mode(color ?? ${config.iconColor === 'accent' ? 'Theme.of(context).colorScheme.primary' : config.iconColor === 'muted' ? 'Theme.of(context).colorScheme.onSurfaceVariant' : config.iconColor === 'currentColor' ? 'Theme.of(context).colorScheme.onSurface' : `const ${color(config.iconColor)}`}, BlendMode.srcIn),
    );
  }
}
`)
  if (badges.length) {
    const size = { sm: 12, md: 14, lg: 16 }
    const radius = { rounded: 6, pill: 99, square: 0 }
    add('lib/site_badge.dart', t`
import 'package:material_ui/material_ui.dart';

${badges.some((b) => b.icon) && "import 'site_icon.dart';"}
import 'site_theme.dart';

enum _Look { ${[...new Set(badges.map((b) => b.look))].join(', ')} }

typedef _Variant = ({_Look look, Color Function(SiteTheme) tone, double size, double radius${badges.some((b) => b.icon) && ', String? icon'}});

final Map<String, _Variant> _variants = {
  ${badges.map((b) => `'${b.id}': (look: _Look.${b.look}, tone: (theme) => theme.${b.tone}, size: ${size[b.size]}, radius: ${radius[b.shape]}${badges.some((x) => x.icon) ? `, icon: ${b.icon ? `'${b.icon.name}'` : 'null'}` : ''}),`).join('\n')}
};

/// A badge whose look comes from its variant.
class SiteBadge extends StatelessWidget {
  const SiteBadge(this.variant, this.text, {super.key});

  final String variant;
  final String text;

  @override
  Widget build(BuildContext context) {
    final theme = SiteColors.of(context);
    final (:look, :tone, :size, :radius${badges.some((b) => b.icon) && ', :icon'}) = _variants[variant]!;
    final color = tone(theme);
    final (background, border, foreground) = switch (look) {
      ${[...new Set(badges.map((b) => b.look))].map((l) => ({ solid: '_Look.solid => (color, color, theme.canvas),', soft: '_Look.soft => (Color.alphaBlend(color.withValues(alpha: 0.1), theme.canvas), Colors.transparent, color),', outline: '_Look.outline => (theme.canvas, color, color),', dot: '_Look.dot => (theme.canvas, theme.line, color),' })[l]).join('\n')}
    };
    return Container(
      padding: EdgeInsets.symmetric(horizontal: size * 0.65, vertical: size * 0.2),
      decoration: BoxDecoration(
        color: background,
        border: Border.all(color: border),
        borderRadius: BorderRadius.circular(radius),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: size * 0.4,
        children: [
          ${badges.some((b) => b.look === 'dot') && 'if (look == _Look.dot) Icon(Icons.circle, size: size * 0.5, color: color),'}
          ${badges.some((b) => b.icon) && 'if (icon != null) SiteIcon(icon, size: size * 1.1, color: foreground),'}
          Text(
            text,
            style: TextStyle(color: foreground, fontSize: size, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}
`)
  }
  add('test/site_theme_test.dart', t`
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:${/^(test|flutter|web|dart|assert|class|if|in|is|new|null|this|true|false|var|void|with)$/.test(dart) ? dart + '_app' : dart}/site_theme.dart';

void main() {
  testWidgets('widgets can read the colours of the theme', (tester) async {
    late SiteTheme found;
    await tester.pumpWidget(
      MaterialApp(
        theme: siteThemes.first.data,
        home: Builder(
          builder: (context) {
            found = SiteColors.of(context);
            return const SizedBox();
          },
        ),
      ),
    );
    expect(found.id, siteThemes.first.id);
  });
}
`)
  // A document that shows items below each other. `up` leads from its folder to web/.
  const isItem = (path: string) => /^(templates|components)\//.test(path)
  const webPage = (path: string, title: string, list: LibraryItem[], up: string, body: (markup: string) => string) => {
    const base = (item: LibraryItem) => `${itemDir(item).slice(4)}/${item.id}`
    const links = sheets.filter((sheet) => !isItem(sheet) || list.some((item) => sheet === base(item) + '.css'))
    const scripts = list.filter((item) => item.js)
    add(`web/${path}`, `<!doctype html>
<html lang="${plan.lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${xml(title)}</title>
${links.map((sheet) => `    <link rel="stylesheet" href="${up}${sheet}" />`).join('\n')}
${early(plan) ? `    <script>
      ${themeScript(plan)}
${multi ? `      // The theme switcher of the app writes to the same storage.
      addEventListener('storage', (event) => {
        if (event.key === '${storageKey(plan)}' && event.newValue) document.documentElement.dataset.theme = event.newValue;
      });
` : ''}    </script>
` : ''}  </head>
  <body>
${body(list.map((item) => `<div class="${itemClass(item)}">\n${item.html}\n</div>`).join('\n'))}
${scripts.length ? `<script type="module">
${scripts.map((item, i) => `  import { mount as mount${i + 1} } from '${up}${base(item)}.js';`).join('\n')}

${scripts.map((item, i) => `  mount${i + 1}(document.querySelector('.kf-${item.id}'));`).join('\n')}
</script>
` : ''}${linked && list.some((item) => item.linked) ? `<script type="module">
  import { startSite } from '${up}library/site.js';

  // The app shows this document in a frame and keeps its page after the # of the address.
  startSite((path) => {
    window.parent.location.hash = path;
  });
</script>
` : ''}  </body>
</html>
`)
  }
  for (const item of items) webPage(`${itemDir(item).slice(4)}/index.html`, item.name, [item], '../../', (markup) => markup)
  for (const page of pages) if (!page.template) webPage(pathOf(page), page.name, page.blocks, '../', (markup) => `<main class="page-blocks">\n${markup}\n</main>`)
  publicFiles(plan, 'web/')
  deployFiles(plan)
  add('web/index.html', t`
<!doctype html>
<html lang="${plan.lang}">
  <head>
    <base href="$FLUTTER_BASE_HREF" />
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${xml(aboutOf(plan, plan.home))}" />
    ${metaTags(plan, plan.home)}
    <title>${xml(config.name)}</title>
    ${iconLink(plan, '')}
    ${lingual && `<script>\n  ${themeScript(plan)}\n</script>`}
  </head>
  <body>
    <script src="flutter_bootstrap.js" async></script>
  </body>
</html>
`)
  add('.gitignore', '.dart_tool/\nbuild/\n.flutter-plugins-dependencies\n.idea/\n.vscode/\n*.iml\n*.log\n.DS_Store\n')
  plainWorkflow(plan, `- uses: ${ACTIONS.flutter}\n  with:\n    flutter-version: ${FLUTTER.version}\n- run: flutter pub get\n- run: flutter analyze\n- run: flutter test\n- run: flutter build web`)
  plainReadme(plan, {
    requirements: [`Flutter ${FLUTTER.version} or newer`, 'Chrome'],
    commands: [['flutter pub get', 'Install the packages'], ['flutter run -d chrome --web-port 5090', 'Start the development server'], ['flutter test', 'Run the tests'], ['flutter analyze', 'Find problems in the code'], ['flutter build web', 'Write the static site to `build/web`']],
    url: 'http://localhost:5090',
    structure: present<StructureEntry>([['lib', 'the pages, theme, icons and badges as Flutter widgets'], plan.templates.length > 0 && ['web/templates', 'each template as a small web page'], pages.some((page) => !page.template) && ['web/pages', 'the pages that are made of components'], items.length > plan.templates.length && ['web/components', 'each component as a small web page'], ['web/css', 'colours and sizes of those pages']]),
    paths: { navigation: '`lib/site_page.dart` lists them.', page: '`/#/library`', themes: 'web/css/themes.css', item: `web/${itemDir(items[0]).slice(4)}`, register: 'the same colours to `lib/site_theme.dart` and the ID to the script of each page below `web`', icon: "SiteIcon('ID')", badge: "SiteBadge('ID', 'TEXT')" },
    notes: 'Theme, icons and badges are Flutter widgets. Flutter draws on a canvas and cannot show HTML itself, so templates and components run as web pages inside the app.',
  })
}
