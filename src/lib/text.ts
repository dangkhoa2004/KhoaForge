const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c])

// Lower case without Vietnamese marks, so "dang nhap" finds "Đăng nhập".
export const norm = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')

export const slug = (value: string) =>
  norm(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
