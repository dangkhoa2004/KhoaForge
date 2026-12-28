import { createStore } from './store.ts'
import { save, userData } from './user-data.ts'

export const toastStore = createStore({ text: '', visible: false })
let timer: ReturnType<typeof setTimeout>
export function toast(text: string) {
  toastStore.set({ text, visible: true })
  clearTimeout(timer)
  timer = setTimeout(() => toastStore.set({ text, visible: false }), 2300)
}
// A toast that also stays in the notification list.
export function notify(text: string) {
  const note = { text, time: new Date().toLocaleString('vi-VN'), read: false }
  if (save('notes', [note, ...userData().notes].slice(0, 40))) toast(text)
}

export async function copy(text: string, label = 'Đã sao chép mã') {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    if (!copyBySelection(text)) return toast('Không thể sao chép. Hãy kiểm tra quyền clipboard.')
  }
  notify(label)
}
// In-app browsers often have no clipboard API.
function copyBySelection(text: string) {
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.top = '0'
  ;(document.querySelector('dialog[open]') || document.body).append(area)
  area.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
  }
}

export interface Question {
  title: string
  detail?: string
  yes?: string
  no?: string
  danger?: boolean
}
export const askStore = createStore<(Question & { answer: (yes: boolean) => void }) | null>(null)
// Replaces the browser's confirm(). Resolves to true only for "yes".
export function ask(title: string, question: Omit<Question, 'title'> = {}) {
  askStore.get()?.answer(false)
  return new Promise<boolean>((answer) => askStore.set({ title, ...question, answer }))
}
