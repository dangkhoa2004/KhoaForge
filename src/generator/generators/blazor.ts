import type { Plan, PlanBadge } from '../types.ts'
import type { IconRecord } from '../../lib/types.ts'
import { pascal } from '../catalog/library.ts'
import { ACTIONS, DOTNET } from '../catalog/versions.ts'
import { itemClass } from '../core/library.ts'
import { entities, templateHtml } from '../core/markup.ts'
import { t, xml } from '../core/text.ts'
import { svgAttributes } from './icons.ts'
import { showcase, TAGS, titleOf, webFiles } from './library.ts'
import { describe, early, plainReadme, plainWorkflow, storageKey, themeScript } from './node.ts'
import { aboutOf, deployFiles, iconLink, label, metaTags, needsSite, publicFiles, word } from './site.ts'
import { itemDir } from './styles.ts'

const string = (value: string) => '"' + String(value).replace(/["\\]/g, '\\$&') + '"'

export default function generate(plan: Plan) {
  const { add, multi, menu, config, items, icons, badges, themes, defaultTheme } = plan
  const sheets = webFiles(plan, 'wwwroot/')
  add('Site.csproj', t`
<Project Sdk="Microsoft.NET.Sdk.BlazorWebAssembly">

  <PropertyGroup>
    <TargetFramework>net${DOTNET.sdk}</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <OverrideHtmlAssetPlaceholders>true</OverrideHtmlAssetPlaceholders>
    <Version>${config.projectVersion}</Version>
    <Description>${xml(describe(plan))}</Description>
    ${config.author && `<Authors>${xml(config.author)}</Authors>`}
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.Components.WebAssembly" Version="${DOTNET.packages}" />
    <PackageReference Include="Microsoft.AspNetCore.Components.WebAssembly.DevServer" Version="${DOTNET.packages}" PrivateAssets="all" />
  </ItemGroup>

</Project>
`)
  add('Properties/launchSettings.json', t`
{
  "profiles": {
    "http": {
      "commandName": "Project",
      "applicationUrl": "http://localhost:5080",
      "environmentVariables": { "ASPNETCORE_ENVIRONMENT": "Development" }
    }
  }
}
`)
  add('Program.cs', t`
${menu && 'using Microsoft.AspNetCore.Components.Web;'}
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;
using Site;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<App>("#app");
${menu && 'builder.RootComponents.Add<HeadOutlet>("head::after");'}
await builder.Build().RunAsync();
`)
  add('_Imports.razor', t`
@using Microsoft.AspNetCore.Components.Routing
@using Microsoft.AspNetCore.Components.Web
@using Microsoft.JSInterop
@using Site
@using Site.Library
${(multi || menu || icons.length || badges.length) && '@using Site.Ui'}
`)
  add('App.razor', t`
<Router AppAssembly="@typeof(App).Assembly">
    <Found Context="routeData">
        <RouteView RouteData="@routeData" />
    </Found>
    <NotFound>
        <main class="app wrap">
            <h1>${word(plan, 'missing')}</h1>
            <a href="./">${word(plan, 'back')}</a>
        </main>
    </NotFound>
</Router>
${menu && '<SiteNav />'}
${multi && '<ThemeSwitcher />'}
`)
  for (const page of plan.pages) {
    const body = page.template ? `<${page.view} />` : `<main class="page-blocks">\n${page.blocks.map((c) => `    <${c.component} />`).join('\n')}\n</main>`
    add(`Pages/${page.path ? pascal(page.path) + 'View' : 'Home'}.razor`, `@page "/${page.path}"\n\n${menu ? `<PageTitle>${entities(titleOf(plan, page))}</PageTitle>\n<HeadContent>\n    <meta name="description" content="${entities(aboutOf(plan, page))}" />\n</HeadContent>\n\n` : ''}${body}\n`)
  }
  if (menu)
    add('Ui/SiteNav.razor', t`
<nav class="app site-nav" aria-label="${word(plan, 'pages')}">
    <ul>
        ${plan.pages.map((page) => `<li><NavLink href="${page.path}" Match="NavLinkMatch.All">${plan.lingual ? page.names.map(([lang, name]) => `<span lang="${lang}">${entities(name)}</span>`).join('') : entities(page.name)}</NavLink></li>`).join('\n')}
    </ul>
</nav>
`)
  if (plan.showcase) add('Pages/LibraryPage.razor', `@page "/library"\n\n${showcase(plan, { ...TAGS, icon: (i: IconRecord) => `<Icon Name="${i.name}" />`, badge: (b: PlanBadge) => `<Badge Variant="${b.id}">${entities(b.text)}</Badge>`, home: '<a href="./">Back to the page</a>' })}\n`)
  for (const item of items)
    add(`Library/${item.component}.razor`, `@inherits LibraryItem

<div @ref="Root" class="${itemClass(item)}">
${templateHtml(item.html, 4)}
</div>
${item.js ? `
@code {
    protected override string Script => "${itemDir(item).slice(4)}/${item.id}.js";
}
` : ''}`)
  add('Library/LibraryItem.cs', t`
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;

namespace Site.Library;

/// <summary>Runs the script of a library item on its element, and stops it when the item goes away.</summary>
public abstract class LibraryItem : ComponentBase, IAsyncDisposable
{
    protected ElementReference Root;
    private IJSObjectReference? interop;
    private IJSObjectReference? behavior;

    [Inject]
    private IJSRuntime Js { get; set; } = default!;

    protected virtual string? Script => null;

    // The script changes the markup, so Blazor renders it only once.
    protected override bool ShouldRender() => false;

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (!firstRender || Script is null) return;
        try
        {
            interop = await Js.InvokeAsync<IJSObjectReference>("import", "./library/interop.js");
            behavior = await interop.InvokeAsync<IJSObjectReference>("start", Root, Script);
        }
        catch (JSException error)
        {
            // The markup still shows without its script.
            Console.Error.WriteLine($"{Script}: {error.Message}");
        }
    }

    public async ValueTask DisposeAsync()
    {
        GC.SuppressFinalize(this);
        try
        {
            if (behavior is not null)
            {
                await behavior.InvokeVoidAsync("stop");
                await behavior.DisposeAsync();
            }
            if (interop is not null) await interop.DisposeAsync();
        }
        catch (JSException)
        {
            // The page is closing, so there is nothing left to stop.
        }
    }
}
`)
  add('wwwroot/library/interop.js', t`
// Called from LibraryItem.cs. The address of the script is relative to the page.
export async function start(element, script) {
  const { mount } = await import(new URL(script, document.baseURI).href);
  return { stop: mount(element) };
}
`)
  if (icons.length)
    add('Ui/Icon.razor', t`
<svg class="icon" ${svgAttributes}><path d="@Paths[Name]" /></svg>

@code {
    [Parameter, EditorRequired]
    public string Name { get; set; } = "";

    // Icons from the KhoaForge library, MIT License.
    private static readonly Dictionary<string, string> Paths = new()
    {
        ${icons.map((i) => `["${i.name}"] = ${string(i.path)},`).join('\n')}
    };
}
`)
  if (badges.length) {
    const withIcon = badges.some((b) => b.icon)
    add('Ui/Badge.razor', t`
<span class="@Classes">${withIcon && '@if (Style.Icon is not null) {<Icon Name="@Style.Icon" />}'}@ChildContent</span>

@code {
    [Parameter, EditorRequired]
    public string Variant { get; set; } = "";

    [Parameter]
    public string? Size { get; set; }

    [Parameter]
    public string? Shape { get; set; }

    [Parameter]
    public RenderFragment? ChildContent { get; set; }

    private Look Style => Variants[Variant];
    private string Classes => $"badge badge-{Style.Kind} badge-tone-{Style.Tone} badge-{Size ?? Style.Size} badge-{Shape ?? Style.Shape}";

    private sealed record Look(string Kind, string Tone, string Size, string Shape${withIcon && ', string? Icon = null'});

    private static readonly Dictionary<string, Look> Variants = new()
    {
        ${badges.map((b) => `["${b.id}"] = new("${b.look}", "${b.tone}", "${b.size}", "${b.shape}"${b.icon ? `, "${b.icon.name}"` : ''}),`).join('\n')}
    };
}
`)
  }
  if (multi) {
    add('Ui/ThemeSwitcher.razor', t`
@inject IJSRuntime Js

<label class="app theme-switcher">
    ${label(plan, 'theme')}
    <select class="input select" value="@theme" @onchange="Change">
        @foreach (var (id, name) in Themes)
        {
            <option value="@id">@name</option>
        }
    </select>
</label>

@code {
    private static readonly (string Id, string Name)[] Themes =
    [
        ${themes.map((x) => `("${x.id}", ${string(x.name)}),`).join('\n')}
    ];
    private string theme = "${defaultTheme.id}";

    protected override async Task OnInitializedAsync()
    {
        try
        {
            theme = await Js.InvokeAsync<string?>("siteTheme.read") ?? theme;
        }
        catch (JSException)
        {
            // Without the script the default theme stays selected.
        }
    }

    private async Task Change(ChangeEventArgs args)
    {
        theme = args.Value as string ?? theme;
        try
        {
            await Js.InvokeVoidAsync("siteTheme.write", theme);
        }
        catch (JSException error)
        {
            Console.Error.WriteLine(error.Message);
        }
    }
}
`)
    add('wwwroot/js/theme.js', themeInterop(plan))
  }
  publicFiles(plan, 'wwwroot/')
  deployFiles(plan)
  add('wwwroot/index.html', t`
<!doctype html>
<html lang="${plan.lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${!menu && `<meta name="description" content="${xml(aboutOf(plan, plan.home))}" />`}
    ${metaTags(plan, plan.home)}
    <title>${xml(config.name)}</title>
    <base href="/" />
    <link rel="preload" id="webassembly" />
    ${iconLink(plan, '')}
    ${sheets.map((path) => `<link rel="stylesheet" href="${path}" />`).join('\n')}
    ${early(plan) && `<!-- Applies the saved ${multi ? 'theme' : 'language'} before the first paint. -->\n<script>\n  ${themeScript(plan)}\n</script>`}
    ${multi && '<script src="js/theme.js"></script>'}
    <script type="importmap"></script>
  </head>
  <body>
    <div id="app"></div>
    <script src="_framework/blazor.webassembly#[.{fingerprint}].js"></script>
    ${needsSite(plan) && `<script type="module">
  import { startSite } from './library/site.js';

  startSite((path, address) => Blazor.navigateTo(address));
</script>`}
  </body>
</html>
`)
  add('.gitignore', 'bin/\nobj/\npublish/\n.vs/\n.vscode/\n.idea/\n*.user\n.DS_Store\n')
  plainWorkflow(plan, `- uses: ${ACTIONS.dotnet}\n  with:\n    dotnet-version: ${DOTNET.sdk}.x\n- run: dotnet publish --configuration Release --output publish`)
  plainReadme(plan, {
    requirements: [`[.NET SDK ${DOTNET.sdk}](https://dotnet.microsoft.com/download)`],
    commands: [['dotnet run', 'Start the development server'], ['dotnet watch', 'Start it and reload after each change'], ['dotnet publish -c Release -o publish', 'Write the static site to `publish/wwwroot`']],
    url: 'http://localhost:5080',
    structure: [['Pages', 'one component for each address'], ['Library', 'the markup of the templates and the components'], ['Ui', 'menu, theme switcher, icons and badges, when selected'], ['wwwroot', 'styles, colours and scripts']],
    paths: { navigation: '`Ui/SiteNav.razor` lists them, and each one is a component in `Pages`.', themes: 'wwwroot/css/themes.css', item: `Library/${items[0].component}.razor`, register: 'its entry to `Ui/ThemeSwitcher.razor` and to the script in `wwwroot/index.html`', icon: '<Icon Name="ID" />', badge: '<Badge Variant="ID">TEXT</Badge>' },
    notes: 'Styles and scripts of an item are in `wwwroot`, next to each other under the ID of the item.',
  })
}
export const themeInterop = (plan: Plan) => t`
// Used by the theme switcher.
window.siteTheme = {
  read: () => document.documentElement.dataset.theme ?? null,
  write(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('${storageKey(plan)}', theme);
    } catch {
      // Storage can be blocked. The theme still applies to this visit.
    }
  },
};
`
