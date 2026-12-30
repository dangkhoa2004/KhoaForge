// Saved Generator projects, in IndexedDB because pictures do not fit into localStorage.
import type { Config } from '../generator/types.ts'

export interface SavedProject {
  id: string
  title: string
  saved: number
  config: Config
}
let opening: Promise<IDBDatabase> | undefined
function open() {
  opening ??= new Promise<IDBDatabase>((done, fail) => {
    const request = indexedDB.open('khoaforge', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' })
      request.result.createObjectStore('work')
    }
    request.onsuccess = () => done(request.result)
    request.onerror = () => fail(request.error)
  }).catch((error) => {
    // The next call may try again.
    opening = undefined
    throw error
  })
  return opening
}
async function run<T>(store: 'projects' | 'work', mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  return new Promise<T>((done, fail) => {
    const transaction = db.transaction(store, mode)
    const request = work(transaction.objectStore(store))
    // A write only counts once the transaction is through, for example when the disk is full.
    transaction.oncomplete = () => done(request.result)
    transaction.onerror = transaction.onabort = () => fail(transaction.error ?? request.error)
  })
}
export const listProjects = async () => ((await run('projects', 'readonly', (s) => s.getAll())) as SavedProject[]).sort((a, b) => b.saved - a.saved)
export const getProject = (id: string) => run('projects', 'readonly', (s) => s.get(id)) as Promise<SavedProject | undefined>
export const putProject = (project: SavedProject) => run('projects', 'readwrite', (s) => s.put(project))
export const deleteProject = (id: string) => run('projects', 'readwrite', (s) => s.delete(id))
// Changes a project that still exists. One that was deleted in another tab stays deleted.
export async function updateProject(id: string, patch: Partial<Omit<SavedProject, 'id'>>) {
  const db = await open()
  return new Promise<boolean>((done, fail) => {
    const transaction = db.transaction('projects', 'readwrite')
    const store = transaction.objectStore('projects')
    const request = store.get(id)
    request.onsuccess = () => request.result && store.put({ ...request.result, ...patch })
    transaction.oncomplete = () => done(!!request.result)
    transaction.onerror = transaction.onabort = () => fail(transaction.error)
  })
}
export const newId = () => crypto.randomUUID()

// The pictures of the configuration that is open now. The rest of it is in localStorage.
export const loadImages = async () => ((await run('work', 'readonly', (s) => s.get('images'))) ?? {}) as Config['images']
export const saveImages = (images: Config['images']) => run('work', 'readwrite', (s) => s.put(images, 'images'))
