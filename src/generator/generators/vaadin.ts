import type { Plan } from '../types.ts'
import { pascal } from '../catalog/library.ts'
import { ACTIONS, VAADIN } from '../catalog/versions.ts'
import { itemClass } from '../core/library.ts'
import { t, xml } from '../core/text.ts'
import { entities } from '../core/markup.ts'
import { svgAttributes } from './icons.ts'
import { LEAD, titleOf, webFiles } from './library.ts'
import { describe, early, plainReadme, plainWorkflow, themeScript } from './node.ts'
import { themeInterop } from './blazor.ts'
import { aboutOf, faviconOf, label, metaTags, needsSite, publicFiles, word } from './site.ts'
import { itemDir } from './styles.ts'

// Java has no \u{...} form, and JSON strings are valid Java strings for everything used here.
const string = (value: string) => JSON.stringify(String(value))
const JAVA = 'src/main/java/site/'
const WEB = 'src/main/resources/META-INF/resources/'

export default function generate(plan: Plan) {
  const { add, multi, menu, config, components, items, icons, badges, themes, defaultTheme } = plan
  const sheets = webFiles(plan, WEB)
  add('pom.xml', t`
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>${VAADIN.springBoot}</version>
    <relativePath />
  </parent>

  <groupId>site</groupId>
  <artifactId>${config.name}</artifactId>
  <version>${config.projectVersion}</version>
  <description>${xml(describe(plan))}</description>

  <properties>
    <java.version>${VAADIN.java}</java.version>
    <vaadin.version>${VAADIN.version}</vaadin.version>
  </properties>

  <dependencyManagement>
    <dependencies>
      <dependency>
        <groupId>com.vaadin</groupId>
        <artifactId>vaadin-bom</artifactId>
        <version>\${vaadin.version}</version>
        <type>pom</type>
        <scope>import</scope>
      </dependency>
    </dependencies>
  </dependencyManagement>

  <dependencies>
    <dependency>
      <groupId>com.vaadin</groupId>
      <artifactId>vaadin-spring-boot-starter</artifactId>
    </dependency>
    <dependency>
      <groupId>com.vaadin</groupId>
      <artifactId>vaadin-dev</artifactId>
      <optional>true</optional>
    </dependency>
  </dependencies>

  <build>
    <defaultGoal>spring-boot:run</defaultGoal>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
      <plugin>
        <groupId>com.vaadin</groupId>
        <artifactId>vaadin-maven-plugin</artifactId>
        <version>\${vaadin.version}</version>
        <executions>
          <execution>
            <goals>
              <goal>build-frontend</goal>
            </goals>
          </execution>
        </executions>
      </plugin>
    </plugins>
  </build>
</project>
`)
  add('src/main/resources/application.properties', 'server.port=${PORT:8080}\nspring.application.name=' + config.name + '\n')
  add(JAVA + 'Application.java', t`
package site;

import com.vaadin.flow.component.page.AppShellConfigurator;
import com.vaadin.flow.component.page.Inline;
import com.vaadin.flow.component.page.Viewport;
import com.vaadin.flow.server.AppShellSettings;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@Viewport("width=device-width, initial-scale=1")
public class Application implements AppShellConfigurator {

    private static final String[] STYLES = {
        ${sheets.map((path) => `"${path}",`).join('\n')}
    };

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }

    @Override
    public void configurePage(AppShellSettings settings) {
        settings.setPageTitle(${string(config.name)});
        settings.addMetaTag("description", ${string(aboutOf(plan, plan.home))});
        settings.addInlineWithContents(${string(metaTags(plan, plan.home))}, Inline.Wrapping.NONE);
        settings.addLink("icon", "${faviconOf(plan).path}");
        for (String style : STYLES) {
            settings.addLink("stylesheet", style);
        }
        ${`// Applies the language${early(plan) ? ' and what the visitor has chosen' : ''} before the first paint.\nsettings.addInlineWithContents(${string(`document.documentElement.lang='${plan.lang}';` + themeScript(plan))}, Inline.Wrapping.JAVASCRIPT);`}
        ${needsSite(plan) && `settings.addInlineWithContents(${string("addEventListener('DOMContentLoaded',()=>import(new URL('library/site.js',document.baseURI).href).then(({startSite})=>startSite()))")}, Inline.Wrapping.JAVASCRIPT);`}
    }
}
`)
  add(JAVA + 'MainLayout.java', t`
package site;

import com.vaadin.flow.component.html.Div;
import com.vaadin.flow.router.RouterLayout;
${menu && 'import site.ui.SiteNav;'}
${multi && 'import site.ui.ThemeSwitcher;'}

/** Surrounds every page. */
public class MainLayout extends Div implements RouterLayout {
    ${(multi || menu) && `public MainLayout() {\n    add(${[menu && 'new SiteNav()', multi && 'new ThemeSwitcher()'].filter(Boolean).join(', ')});\n}`}
}
`)
  const viewOf = (path: string) => pascal(path || 'home') + 'View'
  for (const page of plan.pages) {
    const shown = page.template ? [page.template] : page.blocks
    const container = page.template ? 'Div' : 'Main'
    add(`${JAVA}views/${viewOf(page.path)}.java`, t`
package site.views;

${menu && 'import com.vaadin.flow.component.UI;'}
import com.vaadin.flow.component.html.${container};
${menu && 'import com.vaadin.flow.router.PageTitle;'}
import com.vaadin.flow.router.Route;
import site.MainLayout;
${shown.map((c) => `import site.library.${c.component};`).sort().join('\n')}

${menu && `@PageTitle(${string(titleOf(plan, page))})`}
@Route(value = "${page.path}", layout = MainLayout.class)
public class ${viewOf(page.path)} extends ${container} {
    public ${viewOf(page.path)}() {
        ${!page.template && 'addClassName("page-blocks");'}
        ${shown.map((c) => `add(new ${c.component}());`).join('\n')}
        ${menu && `UI.getCurrent().getPage().executeJs("document.querySelector('meta[name=description]').content = $0", ${string(aboutOf(plan, page))});`}
    }
}
`)
  }
  if (menu)
    add(JAVA + 'ui/SiteNav.java', t`
package site.ui;

import com.vaadin.flow.component.Component;
import com.vaadin.flow.component.html.ListItem;
import com.vaadin.flow.component.html.Nav;
${plan.lingual && 'import com.vaadin.flow.component.html.Span;'}
import com.vaadin.flow.component.html.UnorderedList;
import com.vaadin.flow.router.HighlightConditions;
import com.vaadin.flow.router.RouterLink;
${plan.pages.map((page) => `import site.views.${viewOf(page.path)};`).sort().join('\n')}

/** Links the pages of the site. */
public class SiteNav extends Nav {
    private final UnorderedList list = new UnorderedList();

    public SiteNav() {
        addClassNames("app", "site-nav");
        getElement().setAttribute("aria-label", ${string(word(plan, 'pages'))});
        add(list);
        ${plan.pages.map((page) => `link(${plan.lingual ? '' : string(page.name) + ', '}${viewOf(page.path)}.class${plan.lingual ? page.names.map(([lang, name]) => `, name("${lang}", ${string(name)})`).join('') : ''});`).join('\n')}
    }

    ${plan.lingual && `// The style sheet shows the name in the language of the page.\nprivate static Span name(String language, String text) {\n    Span name = new Span(text);\n    name.getElement().setAttribute("lang", language);\n    return name;\n}\n`}
    private void link(${plan.lingual ? 'Class<? extends Component> view, Component... names' : 'String name, Class<? extends Component> view'}) {
        RouterLink link = new RouterLink(${plan.lingual ? '""' : 'name'}, view);
        ${plan.lingual && 'link.add(names);'}
        link.setHighlightCondition(HighlightConditions.sameLocation());
        link.setHighlightAction((target, current) -> {
            if (current) {
                target.getElement().setAttribute("aria-current", "page");
            } else {
                target.getElement().removeAttribute("aria-current");
            }
        });
        list.add(new ListItem(link));
    }
}
`)
  if (plan.showcase)
    add(JAVA + 'views/LibraryView.java', t`
package site.views;

${components.length > 0 && 'import com.vaadin.flow.component.Component;'}
import com.vaadin.flow.component.html.Anchor;
${components.length > 0 && 'import com.vaadin.flow.component.html.Article;'}
${badges.length + components.length > 0 && 'import com.vaadin.flow.component.html.Div;'}
import com.vaadin.flow.component.html.H1;
import com.vaadin.flow.component.html.H2;
${components.length > 0 && 'import com.vaadin.flow.component.html.H3;'}
${plan.logos.length > 0 && 'import com.vaadin.flow.component.html.Image;'}
${icons.length + plan.logos.length > 0 && 'import com.vaadin.flow.component.html.ListItem;'}
import com.vaadin.flow.component.html.Main;
import com.vaadin.flow.component.html.Paragraph;
import com.vaadin.flow.component.html.Section;
${icons.length + plan.logos.length > 0 && 'import com.vaadin.flow.component.html.Span;\nimport com.vaadin.flow.component.html.UnorderedList;'}
import com.vaadin.flow.router.Route;
import site.MainLayout;
${components.length > 0 && 'import site.library.*;'}
${badges.length > 0 && 'import site.ui.Badge;'}
${icons.length > 0 && 'import site.ui.SiteIcon;'}

@Route(value = "library", layout = MainLayout.class)
public class LibraryView extends Main {
    public LibraryView() {
        addClassNames("app", "wrap");
        Paragraph lead = new Paragraph(${string(LEAD)});
        lead.addClassName("lead");
        add(new H1("Library"), lead, new Anchor("/", "Back to the page"));
        ${[components.length && 'components', icons.length && 'icons', badges.length && 'badges', plan.logos.length && 'logos'].filter(Boolean).map((x) => `add(${x}());`).join('\n')}
    }
    ${components.length > 0 && `
    private static Section components() {
        Section section = new Section(new H2("Components"));
        ${components.map((c) => `section.add(sample(${string(c.name)}, new ${c.component}()));`).join('\n        ')}
        return section;
    }

    private static Article sample(String name, Component item) {
        Div stage = new Div(item);
        stage.addClassName("stage");
        Article article = new Article(new H3(name), stage);
        article.addClassName("sample");
        return article;
    }`}
    ${icons.length > 0 && `
    private static Section icons() {
        UnorderedList list = new UnorderedList();
        list.addClassName("icon-grid");
        for (String name : SiteIcon.names()) {
            list.add(new ListItem(new SiteIcon(name), new Span(name)));
        }
        return new Section(new H2("Icons"), list);
    }`}
    ${plan.logos.length > 0 && `
    private static Section logos() {
        UnorderedList list = new UnorderedList();
        list.addClassName("logo-grid");
        ${plan.logos.map((l) => `{ Image img = new Image(${string(l.url)}, ${string(l.name)}); img.addClassName("logo-img"); list.add(new ListItem(img, new Span(${string(l.name)}))); }`).join('\n        ')}
        return new Section(new H2("Logos"), list);
    }`}
    ${badges.length > 0 && `
    private static Section badges() {
        Div row = new Div();
        row.addClassName("badge-row");
        ${badges.map((b) => `row.add(new Badge("${b.id}", ${string(b.text)}));`).join('\n        ')}
        return new Section(new H2("Badges"), row);
    }`}
}
`)
  add(JAVA + 'library/LibraryItem.java', t`
package site.library;

import com.vaadin.flow.component.AttachEvent;
import com.vaadin.flow.component.Html;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;

/**
 * Shows the markup of a library item and runs its script. The script stops by itself when the
 * element leaves the page.
 */
public abstract class LibraryItem extends Html {
    private final String script;

    protected LibraryItem(String markup, String script) {
        super(read(markup));
        this.script = script;
    }

    @Override
    protected void onAttach(AttachEvent event) {
        super.onAttach(event);
        if (script != null) {
            getElement().executeJs("import(new URL($0, document.baseURI).href).then(({ mount }) => mount(this))", script);
        }
    }

    private static String read(String path) {
        try (InputStream in = LibraryItem.class.getResourceAsStream(path)) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
    }
}
`)
  for (const item of items) {
    add(`src/main/resources/site/library/${item.id}.html`, `<div class="${itemClass(item)}">\n${item.html}\n</div>\n`)
    add(`${JAVA}library/${item.component}.java`, t`
package site.library;

/** ${entities(item.name)}, from the KhoaForge library. */
public class ${item.component} extends LibraryItem {
    public ${item.component}() {
        super("${item.id}.html", ${item.js ? `"${itemDir(item).slice(4)}/${item.id}.js"` : 'null'});
    }
}
`)
  }
  // The largest list has 500 entries, which Map.of and a single method could not hold comfortably.
  if (icons.length) {
    add('src/main/resources/site/ui/icons.properties', '# Icons from the KhoaForge library, MIT License.\n' + icons.map((i) => `${i.name}=${i.path}`).join('\n') + '\n')
    add(JAVA + 'ui/SiteIcon.java', t`
package site.ui;

import com.vaadin.flow.component.Html;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Properties;

/** One of the icons listed in icons.properties. */
public class SiteIcon extends Html {
    private static final Properties PATHS = load();

    public SiteIcon(String name) {
        super(svg(name));
    }

    public static List<String> names() {
        return PATHS.stringPropertyNames().stream().sorted().toList();
    }

    private static String svg(String name) {
        String path = PATHS.getProperty(name);
        if (path == null) {
            throw new IllegalArgumentException("Unknown icon " + name);
        }
        return """
            <span style="display:contents"><svg class="icon" ${svgAttributes}><path d="%s"/></svg></span>""".formatted(path);
    }

    private static Properties load() {
        Properties paths = new Properties();
        try (InputStream in = SiteIcon.class.getResourceAsStream("icons.properties")) {
            paths.load(in);
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
        return paths;
    }
}
`)
  }
  if (badges.length) {
    const withIcon = badges.some((b) => b.icon)
    add(JAVA + 'ui/Badge.java', t`
package site.ui;

import com.vaadin.flow.component.Text;
import com.vaadin.flow.component.html.Span;

/** A badge whose look comes from its variant. */
public class Badge extends Span {
    public Badge(String variant, String text) {
        addClassName("badge");
        switch (variant) {
            ${badges.map((b) => `case "${b.id}" -> ${b.icon ? '{\n    ' : ''}addClassNames("badge-${b.look}", "badge-tone-${b.tone}", "badge-${b.size}", "badge-${b.shape}");${b.icon ? `\n    add(new SiteIcon("${b.icon.name}"));\n}` : ''}`).join('\n')}
            default -> throw new IllegalArgumentException("Unknown badge " + variant);
        }
        add(new Text(text));
    }
}
`.replace(withIcon ? '\0' : '\0', ''))
  }
  if (multi) {
    add(WEB + 'js/theme.js', themeInterop(plan))
    add(JAVA + 'ui/ThemeSwitcher.java', t`
package site.ui;

import com.vaadin.flow.component.AttachEvent;
import com.vaadin.flow.component.Html;
import com.vaadin.flow.component.dependency.JavaScript;

/** Lets visitors choose a theme. The browser remembers the choice, so the server does not need it. */
@JavaScript("context://js/theme.js")
public class ThemeSwitcher extends Html {
    public ThemeSwitcher() {
        super("""
            <label class="app theme-switcher">${label(plan, 'theme')}
              <select class="input select">
                ${themes.map((x) => `<option value="${x.id}">${x.name}</option>`).join('\n                ')}
              </select>
            </label>""");
    }

    @Override
    protected void onAttach(AttachEvent event) {
        super.onAttach(event);
        getElement().executeJs("""
            const select = this.querySelector('select');
            select.value = window.siteTheme.read() ?? '${defaultTheme.id}';
            select.onchange = () => window.siteTheme.write(select.value);""");
    }
}
`)
  }
  publicFiles(plan, WEB)
  add('.gitignore', 'target/\nnode_modules/\nsrc/main/frontend/generated/\nsrc/main/bundles/\npackage.json\npackage-lock.json\nvite.generated.ts\nvite.config.ts\ntsconfig.json\ntypes.d.ts\n.idea/\n.vscode/\n*.log\n.DS_Store\n')
  plainWorkflow(plan, `- uses: ${ACTIONS.java}\n  with:\n    distribution: temurin\n    java-version: ${VAADIN.java}\n    cache: maven\n- run: mvn --batch-mode verify`)
  plainReadme(plan, {
    requirements: [`JDK ${VAADIN.java} or newer`, 'Maven 3.9 or newer'],
    commands: [['mvn', 'Start the development server'], ['mvn package', 'Build the runnable JAR in `target`'], [`java -jar target/${config.name}-${config.projectVersion}.jar`, 'Run the built application']],
    url: 'http://localhost:8080',
    structure: [['src/main/java/site/views', 'one class for each address'], ['src/main/java/site/library', 'one component for each library item'], ['src/main/resources/site/library', 'the markup of the items'], [WEB.slice(0, -1), 'styles, colours and scripts']],
    paths: { navigation: '`site/ui/SiteNav.java` lists them, and each one is a class in `site/views`.', themes: WEB + 'css/themes.css', item: 'src/main/resources/site/library', register: 'its entry to `ThemeSwitcher.java` and to the script in `Application.java`', icon: 'new SiteIcon("ID")', badge: 'new Badge("ID", "TEXT")' },
    notes: 'Vaadin Flow keeps the user interface in Java on a server, so this project needs a Java host instead of a static one.',
  })
}
