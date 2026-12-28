// Phones with a decorative system font would otherwise show previews in it. The sandboxed frame
// loads the site font by URL, which works on hosts that allow cross-origin reads.
const LATIN = 'U+20-7E,U+A0-FF,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC'
const VIETNAMESE = 'U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-309,U+323,U+1EA0-1EF9,U+20AB'
// The bundler needs every file name written out.
const FILES = [
  [400, VIETNAMESE, new URL('../fonts/be-vietnam-pro-400-vi.woff2', import.meta.url)],
  [400, LATIN, new URL('../fonts/be-vietnam-pro-400-latin.woff2', import.meta.url)],
  [600, VIETNAMESE, new URL('../fonts/be-vietnam-pro-600-vi.woff2', import.meta.url)],
  [600, LATIN, new URL('../fonts/be-vietnam-pro-600-latin.woff2', import.meta.url)],
  [700, VIETNAMESE, new URL('../fonts/be-vietnam-pro-700-vi.woff2', import.meta.url)],
  [700, LATIN, new URL('../fonts/be-vietnam-pro-700-latin.woff2', import.meta.url)],
] as const
export const previewFonts = () =>
  `<style>${FILES.map(
    ([weight, range, url]) =>
      `@font-face{font-family:'Be Vietnam Pro';font-weight:${weight};font-display:swap;unicode-range:${range};src:url(${new URL(url.href, location.href)})}`,
  ).join('')}</style>`
