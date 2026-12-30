import { BASE } from '../routes.ts'

// The page that a guest came from, to go back there after signing in. It stays in this tab, because
// the address of the Generator can hold a whole project, which should not reach the server.
const KEY = 'khoaforge-return'
const ACCOUNT_PAGES = /^\/(login|register|forgot-password|reset-password|verify-email|account)\//

export function rememberPage() {
  const path = location.pathname.slice(BASE.length) + location.search + location.hash
  if (ACCOUNT_PAGES.test(path)) return
  try {
    sessionStorage.setItem(KEY, path)
  } catch {
    // The profile opens instead.
  }
}
export function forgetPage() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was stored.
  }
}
export function pageAfterSignIn() {
  try {
    const path = sessionStorage.getItem(KEY)
    // Two slashes would lead to another site.
    if (path && /^\/(?![/\\])/.test(path)) return path
  } catch {
    // The profile opens instead.
  }
  return '/profile/'
}
