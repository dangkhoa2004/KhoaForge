// The Firebase project that keeps the accounts of this site. These values name the project and are
// public in every web app that uses Firebase. What protects the data is firestore.rules.
// Without them the site works as before and offers no accounts. See docs/accounts.md.
export interface FirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
}
// The date of PRIVACY.md. An account keeps which version its owner agreed to, and when.
export const POLICY_VERSION = '2026-12-30'
export type Provider = 'google' | 'github'

export const CONFIG: FirebaseConfig | null = {
  apiKey: 'AIzaSyBE7de8gi0DYd_HxAFmbJUmORM7eC8ULHc',
  authDomain: 'khoaforge.firebaseapp.com',
  projectId: 'khoaforge',
  appId: '1:333069359175:web:9840c7ca6a9495e8f93962',
}
// Each one also has to be turned on in the Firebase console.
export const PROVIDERS: Provider[] = ['google']

// The browser tests use the emulators of Firebase, or no accounts at all ("off"). Only a page on this
// computer can choose that.
export const EMULATOR = { auth: 9399, firestore: 9398, flag: 'khoaforge-emulator' }
const DEMO: FirebaseConfig = { apiKey: 'demo', authDomain: 'demo-khoaforge.firebaseapp.com', projectId: 'demo-khoaforge', appId: 'demo' }
function testing() {
  if (typeof location === 'undefined' || !['localhost', '127.0.0.1'].includes(location.hostname)) return null
  try {
    return localStorage.getItem(EMULATOR.flag)
  } catch {
    return null
  }
}
export const emulated = () => ![null, 'off'].includes(testing())
export const activeConfig = () => (testing() === 'off' ? null : emulated() ? DEMO : CONFIG)
