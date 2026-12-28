// A small tokenizer for the source view. It only wraps escaped text in spans.
const escape = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const STRING = `"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'`
const KEYWORDS =
  'as|async|await|break|case|catch|const|default|do|else|export|extends|false|finally|for|from|function|if|import|in|interface|let|new|null|of|return|switch|throw|true|try|type|typeof|undefined|while'
const CODE = `(?<c>/\\*[^]*?\\*/|(?<![:"'])//.*|<!--[^]*?-->)|(?<s>${STRING}|\`(?:\\\\.|[^\`\\\\])*\`)|(?<t></?[A-Za-z][\\w.-]*(?=[\\s/>])|(?<=[\\w"'}\\s])/?>(?=\\s*[<\\n{]|$))|(?<k>(?<![\\w.$-])(?:${KEYWORDS})(?![\\w$-]))|(?<n>(?<![\\w#-])\\d[\\d.]*)`
const RULES = {
  code: CODE,
  markup: `(?<c><!--[^]*?-->)|(?<t></?[A-Za-z][\\w.-]*|/?>)|(?<s>"[^"\\n]*")`,
  css: `(?<c>/\\*[^]*?\\*/)|(?<s>${STRING})|(?<k>--[\\w-]+|@[\\w-]+)|(?<n>#[\\da-fA-F]{3,8}\\b|(?<![\\w-])\\d[\\d.]*(?:[a-z]+|%)?)`,
  json: `(?<k>"(?:\\\\.|[^"\\\\])*"(?=\\s*:))|(?<s>"(?:\\\\.|[^"\\\\])*")|(?<n>\\b(?:true|false|null|\\d[\\d.]*)\\b)`,
  config: `(?<c>(?<=^|\\s)#.*)|(?<s>${STRING})|(?<k>^\\s*-?\\s*[\\w.-]+(?=:)|^[A-Z]+(?=\\s))`,
  markdown: `(?<k>^#{1,6} .*)|(?<c>^\`\`\`.*)|(?<s>\`[^\`\\n]+\`)|(?<t>\\*\\*[^*\\n]+\\*\\*)`,
}
const KIND = {
  typescript: 'code', tsx: 'code', javascript: 'code', jsx: 'code', vue: 'code', svelte: 'code',
  html: 'markup', xml: 'markup', css: 'css', json: 'json', yaml: 'config', dockerfile: 'config', nginx: 'config',
  properties: 'config', markdown: 'markdown',
}
export function highlight(text, language) {
  const rule = RULES[KIND[language]]
  if (!rule) return escape(text)
  let out = ''
  let at = 0
  for (const m of text.matchAll(new RegExp(rule, 'gm'))) {
    const kind = Object.keys(m.groups).find((k) => m.groups[k] !== undefined)
    out += escape(text.slice(at, m.index)) + `<i class="tok-${kind}">${escape(m[0])}</i>`
    at = m.index + m[0].length
  }
  return out + escape(text.slice(at))
}
