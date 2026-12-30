// The sign-in part of Firebase. Only account.ts loads this file, and only when someone needs it.
import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, GithubAuthProvider, GoogleAuthProvider,
  indexedDBLocalPersistence, initializeAuth, type AuthProvider,
} from 'firebase/auth'
import { activeConfig, EMULATOR, emulated, type Provider } from './config.ts'

export {
  applyActionCode, confirmPasswordReset, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, reload, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword, updateProfile, verifyPasswordResetCode, type User,
} from 'firebase/auth'

// The window of another provider needs a hidden frame. Phones refuse a window that opens late, so
// the pages that offer it prepare the frame, and all others do without.
export const popup = browserPopupRedirectResolver
export const app = initializeApp(activeConfig()!)
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  popupRedirectResolver: /\/(login|register)\/$/.test(location.pathname) ? popup : undefined,
})
if (emulated()) connectAuthEmulator(auth, `http://127.0.0.1:${EMULATOR.auth}`, { disableWarnings: true })
auth.languageCode = 'vi'

export function providerOf(name: Provider): AuthProvider {
  if (name === 'github') return new GithubAuthProvider()
  return new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' })
}
