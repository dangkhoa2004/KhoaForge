// The file tree and the source view.
import { highlight } from './highlight.js'

const sizeOf = (bytes) => (bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + ' KB')
export const totalSize = (files) => sizeOf(files.reduce((sum, f) => sum + new TextEncoder().encode(f.content).length, 0))

function nest(files) {
  const root = { folders: new Map(), files: [] }
  for (const file of files) {
    let at = root
    const parts = file.path.split('/')
    parts.slice(0, -1).forEach((part, i) => {
      if (!at.folders.has(part)) at.folders.set(part, { path: parts.slice(0, i + 1).join('/'), folders: new Map(), files: [] })
      at = at.folders.get(part)
    })
    at.files.push(file)
  }
  return root
}
export function tree(files, { open, selected, icon, esc }) {
  const level = (node) =>
    `<ul>${[...node.folders].map(([name, folder]) => {
      const on = open.has(folder.path)
      return `<li><button type="button" data-g="folder" data-id="${esc(folder.path)}" aria-expanded="${on}">${icon('down', 14)}${icon(on ? 'folderopen' : 'folder', 16)}<span>${esc(name)}</span></button>${on ? level(folder) : ''}</li>`
    }).join('')}${node.files.map((file) => {
      const name = file.path.split('/').pop()
      const symbol = /\.(svg)$/.test(name) ? 'fileimage' : /\.(md|txt)$|^\./.test(name) ? 'filetext' : 'filecode'
      return `<li><button type="button" class="g-file" data-g="file" data-id="${esc(file.path)}" ${file.path === selected ? 'aria-current="true"' : ''}>${icon(symbol, 16)}<span>${esc(name)}</span></button></li>`
    }).join('')}</ul>`
  return level(nest(files))
}
export function source(file, { t, icon, esc }) {
  const text = file.content.replace(/\n$/, '')
  const n = text.split('\n').length
  return `<div class="g-source-head"><code title="${esc(file.path)}">${esc(file.path)}</code><small>${t('lines', { n })}</small><button type="button" class="chip" data-g="copy-file">${icon('copy', 15)}${t('copy')}</button></div>
  <div class="g-code" tabindex="0" role="region" aria-label="${esc(t('source', { path: file.path }))}"><pre class="g-lines" aria-hidden="true">${Array.from({ length: n }, (_, i) => i + 1).join('\n')}</pre><pre><code>${highlight(text, file.language)}</code></pre></div>`
}
