import type { ProjectFile } from './types.ts'

export interface Folder {
  path: string
  folders: Map<string, Folder>
  files: ProjectFile[]
}
const folder = (path: string): Folder => ({ path, folders: new Map(), files: [] })
export function nest(files: ProjectFile[]) {
  const root = folder('')
  for (const file of files) {
    let at = root
    for (const path of foldersOf(file.path)) {
      const name = path.split('/').at(-1)!
      if (!at.folders.has(name)) at.folders.set(name, folder(path))
      at = at.folders.get(name)!
    }
    at.files.push(file)
  }
  return root
}
// "src/ui/icons.ts" gives "src" and "src/ui".
export const foldersOf = (path: string) => path.split('/').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('/'))
export function totalSize(files: ProjectFile[]) {
  const bytes = files.reduce((sum, file) => sum + (file.binary ? file.content.length * 0.75 : new TextEncoder().encode(file.content).length), 0)
  return bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + ' KB'
}
