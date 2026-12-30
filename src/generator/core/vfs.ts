// The in-memory project. Preview and ZIP both read this one result.
import type { ProjectFile } from '../types.ts'

const LANGUAGES: Record<string, string> = {
  ts: 'typescript', mts: 'typescript', tsx: 'tsx', js: 'javascript', mjs: 'javascript', jsx: 'jsx',
  json: 'json', css: 'css', html: 'html', vue: 'vue', svelte: 'svelte', astro: 'astro', razor: 'razor', cs: 'csharp', csproj: 'xml',
  java: 'java', xml: 'xml', properties: 'properties', dart: 'dart', yml: 'yaml', yaml: 'yaml', md: 'markdown', svg: 'xml', conf: 'nginx',
  toml: 'properties', webp: 'image', png: 'image', jpg: 'image',
}
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i

export function languageOf(path: string) {
  const name = path.split('/').pop()!
  if (name === 'Dockerfile') return 'dockerfile'
  if (/^\.(env|git|docker|prettierignore)/.test(name)) return 'properties'
  return LANGUAGES[name.split('.').pop()!] || 'text'
}

// Relative, forward slashes only, and extractable on Windows, macOS and Linux.
export function safePath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    path.length > 0 &&
    path.length <= 200 &&
    path.split('/').every(
      (part) =>
        part &&
        part !== '.' &&
        part !== '..' &&
        !/[<>:"|?*\\\x00-\x1f\x7f]/.test(part) &&
        !/[. ]$/.test(part) &&
        !RESERVED.test(part),
    )
  )
}

export class VirtualFS {
  #files = new Map<string, ProjectFile>()
  // Case-insensitive, because the project may be extracted on such a file system.
  add(path: string, content: string, { executable = false, binary = false }: { executable?: boolean; binary?: boolean } = {}) {
    if (!safePath(path)) throw Error('Unsafe path: ' + path)
    const key = path.toLowerCase()
    if (this.#files.has(key)) throw Error('Duplicate file: ' + path)
    if (typeof content !== 'string') throw Error('No content: ' + path)
    this.#files.set(key, { path, content, language: languageOf(path), executable, ...(binary && { binary }) })
  }
  // Sorted by code unit, so the order never depends on the locale or on insertion.
  list() {
    return [...this.#files.values()].sort((a, b) => (a.path < b.path ? -1 : 1))
  }
}
