import type { User } from './firebase.ts'
import { useSyncExternalStore } from 'react'
import { createStore, useStore } from '../store.ts'
import { forgetUserData, reloadUserData, save, userData } from '../user-data.ts'
import { BASE } from '../routes.ts'
import { activeConfig, CONFIG, type Provider } from './config.ts'
import { forgetPage } from './return.ts'
import { forgetBase, startSync, stopSync, syncNow } from './sync.ts'

export interface Account {
  uid: string
  email: string
  verified: boolean
  // Whether the account has a password of its own, and which other ways to sign in it knows.
  password: boolean
  providers: string[]
}
// undefined until it is known whether someone is signed in.
const store = createStore<Account | null | undefined>(undefined)
export const useAccount = () => useStore(store, undefined)

const available = createStore(typeof window === 'undefined' ? CONFIG !== null : activeConfig() !== null)
export const useAccounts = () => useStore(available, CONFIG !== null)

// Firebase is large, so a visitor without an account never loads it outside the account pages.
// The script in the head reads it as well.
const SIGNED_IN = 'khoaforge-signed-in'
function remembered() {
  try {
    return localStorage.getItem(SIGNED_IN) !== null
  } catch {
    return false
  }
}
function remember(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN, '1')
    else localStorage.removeItem(SIGNED_IN)
  } catch {
    // The account pages still find out by asking Firebase.
  }
  document.documentElement.toggleAttribute('data-signed-in', signedIn)
}
// A visitor who can sign in and has not. Someone who was signed in last time counts as signed in
// while Firebase loads, and also without a connection. The server renders the page for a guest.
export const isGuest = () => available.get() && (store.get() === null || (store.get() === undefined && !remembered()))
export const useGuest = () => useSyncExternalStore(store.subscribe, isGuest, () => CONFIG !== null)
let loading: Promise<typeof import('./firebase.ts')> | undefined
export function loadFirebase() {
  loading ??= import('./firebase.ts').then(
    (firebase) => {
      firebase.onAuthStateChanged(firebase.auth, show)
      return firebase
    },
    (error) => {
      loading = undefined
      throw Object.assign(Error('Firebase did not load', { cause: error }), { code: 'auth/network-request-failed' })
    },
  )
  return loading
}
export function startAccount() {
  if (!available.get()) return
  if (remembered()) loadFirebase().catch(console.warn)
  else if (store.get() === undefined) store.set(null)
}
function show(user: User | null) {
  const before = remembered()
  remember(!!user)
  if (!user) {
    stopSync()
    // The session ended without signOut, for example because the account was deleted or got a new
    // password on another device. Its data leaves this device all the same.
    if (before) {
      forgetBase()
      forgetUserData()
      forgetPage()
    }
    // Another tab may have signed out and removed the data.
    if (store.get()) reloadUserData()
    return store.set(null)
  }
  const providers = user.providerData.map((v) => v.providerId)
  store.set({ uid: user.uid, email: user.email ?? '', verified: user.emailVerified, password: providers.includes('password'), providers: providers.filter((id) => id !== 'password') })
  startSync(user.uid, user.displayName ?? '')
}
async function current() {
  const firebase = await loadFirebase()
  await firebase.auth.authStateReady()
  const user = firebase.auth.currentUser
  if (!user) throw Object.assign(Error('Nobody is signed in'), { code: 'auth/user-token-expired' })
  return { firebase, user }
}

// The forms that call this only go on after a yes. The account works without the note.
function keepConsent(uid: string) {
  import('./cloud.ts').then((cloud) => cloud.recordConsent(uid)).catch(console.warn)
}

// Emails lead back to this site, wherever it runs.
const linkTo = (path: string) => ({ url: location.origin + BASE + path })
export async function register(name: string, email: string, password: string) {
  const firebase = await loadFirebase()
  const { user } = await firebase.createUserWithEmailAndPassword(firebase.auth, email, password)
  save('prefs', { ...userData().prefs, name })
  keepConsent(user.uid)
  // The account exists from here on. A lost email can be sent again from the next page.
  await Promise.allSettled([firebase.updateProfile(user, { displayName: name }), firebase.sendEmailVerification(user, linkTo('/profile/'))])
}
export async function signIn(email: string, password: string) {
  const firebase = await loadFirebase()
  await firebase.signInWithEmailAndPassword(firebase.auth, email, password)
}
export async function signInWith(provider: Provider) {
  const firebase = await loadFirebase()
  const { user } = await firebase.signInWithPopup(firebase.auth, firebase.providerOf(provider), firebase.popup)
  keepConsent(user.uid)
}
export async function requestReset(email: string) {
  const firebase = await loadFirebase()
  try {
    await firebase.sendPasswordResetEmail(firebase.auth, email, linkTo('/login/'))
  } catch (error) {
    // Saying so would tell anyone which addresses have an account.
    if ((error as { code?: string }).code !== 'auth/user-not-found') throw error
  }
}
export async function checkReset(code: string) {
  const firebase = await loadFirebase()
  return firebase.verifyPasswordResetCode(firebase.auth, code)
}
export async function finishReset(code: string, password: string) {
  const firebase = await loadFirebase()
  await firebase.confirmPasswordReset(firebase.auth, code, password)
}
// A code works once, but React may ask for it twice.
const applied = new Map<string, Promise<void>>()
export function verifyEmail(code: string) {
  const known = applied.get(code)
  if (known) return known
  const result = loadFirebase().then(async (firebase) => {
    await firebase.applyActionCode(firebase.auth, code)
    await refreshAccount().catch(() => {})
  })
  applied.set(code, result)
  return result
}
export async function resendVerification() {
  const { firebase, user } = await current()
  await firebase.sendEmailVerification(user, linkTo('/profile/'))
}
// Asks the server again, for example after the email was confirmed on another device.
export async function refreshAccount() {
  const { firebase, user } = await current()
  await firebase.reload(user)
  show(firebase.auth.currentUser)
  return !!firebase.auth.currentUser?.emailVerified
}
async function confirmIdentity(password: string) {
  const { firebase, user } = await current()
  if (user.providerData.some((v) => v.providerId === 'password')) {
    await firebase.reauthenticateWithCredential(user, firebase.EmailAuthProvider.credential(user.email!, password))
  } else {
    const provider = user.providerData.some((v) => v.providerId === 'github.com') ? 'github' : 'google'
    await firebase.reauthenticateWithPopup(user, firebase.providerOf(provider), firebase.popup)
  }
  return { firebase, user }
}
export async function changePassword(old: string, next: string) {
  const { firebase, user } = await confirmIdentity(old)
  await firebase.updatePassword(user, next)
}
// The account keeps its data, so nothing of it stays on this device. Own designs and Generator
// projects are not part of the account, exist only here and stay.
export async function signOut() {
  const { firebase, user } = await current()
  // Other tabs read the data again as soon as they notice, so it has to be gone by then.
  stopSync()
  forgetBase()
  forgetUserData()
  forgetPage()
  try {
    await firebase.signOut(firebase.auth)
  } catch (error) {
    // Still signed in, so the account brings everything back.
    show(user)
    throw error
  }
}
export async function deleteAccount(password: string) {
  const { firebase, user } = await confirmIdentity(password)
  const { erase } = await import('./cloud.ts')
  // From here on nothing may write the document again.
  stopSync()
  try {
    await erase(user.uid)
    await firebase.deleteUser(user)
  } catch (error) {
    show(user)
    throw error
  }
  // Without an account nobody could remove it here any more, and the next one would receive it.
  forgetBase()
  forgetUserData()
  forgetPage()
}
export { syncNow }
