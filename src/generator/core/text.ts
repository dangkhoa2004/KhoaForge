// Template tag. Falsy values disappear, and so does a line that held nothing else. A value with
// several lines keeps the indentation of the line it is placed on.
export function t(strings: TemplateStringsArray, ...values: unknown[]) {
  // Raw text keeps code escapes such as \n as they are. Only \` and \${ are needed to write templates.
  const raw = strings.raw.map((s) => s.replace(/\\(`|\$\{)/g, '$1'))
  let out = raw[0].replace(/^\n/, '')
  values.forEach((value, i) => {
    const empty = value === false || value === null || value === undefined || value === ''
    const indent = out.slice(out.lastIndexOf('\n') + 1).match(/^\s*/)![0]
    out += empty ? '\0' : String(value).replace(/\n$/, '').replace(/\n(?=[^\n])/g, '\n' + indent)
    out += raw[i + 1]
  })
  return out
    .replace(/^[ \t]*\0[ \t\0]*\n/gm, '')
    .replaceAll('\0', '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .replace(/\n*$/, '\n')
}

// Leaves out what a condition switched off.
export const present = <T>(list: readonly (T | false | 0 | '' | null | undefined)[]) => list.filter(Boolean) as T[]

// Each function escapes one value for one kind of file.
export function jsString(value: unknown) {
  // Written as an escape, a closing tag cannot end the script block of a Vue or Svelte file.
  const text = JSON.stringify(String(value)).slice(1, -1).replaceAll('\\"', '"').replaceAll('</', '\\u003c/')
  const [single, double] = [text.split("'").length, text.split('"').length]
  return single > double ? '"' + text.replaceAll('"', '\\"') + '"' : "'" + text.replaceAll("'", "\\'") + "'"
}
const XML: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const xml = (value: unknown) =>
  String(value).replace(/[&<>"']/g, (c) => XML[c])
export const markdown = (value: unknown) => String(value).replace(/[\\`*_{}[\]<>()#+!|~]/g, '\\$&')
export const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
