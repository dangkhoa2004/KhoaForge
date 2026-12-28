import { PREVIEW_BASE, PREVIEW_UTILITIES } from '../data/preview-css.ts'
import { currentMode, type Mode } from './themes.ts'
import { previewFonts } from './preview-fonts.ts'
import { isLocal } from './routes.ts'
import { wheelBridge } from './scroll.ts'
import { esc } from './text.ts'
import type { Item } from './types.ts'
import { userData } from './user-data.ts'

export type Source = Pick<Item, 'id' | 'name' | 'html' | 'css' | 'javascript'>
export const PARTS = ['HTML', 'CSS', 'JavaScript', 'Full Code'] as const
export type Part = (typeof PARTS)[number]

// Designs that were made in this browser may use any class of the site's own stylesheet.
function siteStyles() {
  try {
    return [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((rule) => !(rule instanceof CSSFontFaceRule))
      .map((rule) => rule.cssText)
      .join('\n')
  } catch {
    return PREVIEW_UTILITIES
  }
}

// The parts of a design as people copy them. "Full Code" is a document that runs on its own.
export function bundle(v: Source, theme: Mode = currentMode()): Record<Part, string> {
  const css = [
    isLocal(v.id) ? siteStyles() : PREVIEW_UTILITIES,
    PREVIEW_BASE,
    v.css,
    userData().prefs.reduce ? '*,*:before,*:after{animation:none!important;transition:none!important}' : '',
  ].join('\n')
  const full = `<!doctype html>
<html lang="vi" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(v.name)}</title>
<style>
${css}
</style>
</head>
<body>
${v.html}
<script>
${v.javascript.replace(/<\/script/gi, '<\\/script')}
</script>
</body>
</html>`
  return { HTML: v.html, CSS: css, JavaScript: v.javascript, 'Full Code': full }
}

const SELECTION =
  '<style>body{-webkit-user-select:none;user-select:none}input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}</style>'
// The same document with restrictions, for a sandboxed frame. Exported documents do not get them.
export function previewDocument(v: Source, theme?: Mode, extra = '') {
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data: ${location.origin}; base-uri 'none'; form-action 'none'">`
  return bundle(v, theme)['Full Code'].replace('<head>', () => '<head>' + policy + previewFonts() + SELECTION + wheelBridge() + extra)
}
// allow-forms lets submit events and form[method=dialog] run. The policy above still has
// form-action 'none', so no form can send data anywhere.
export const SANDBOX = 'allow-scripts allow-forms'
