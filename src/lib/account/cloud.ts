// The document of one account. Loaded after someone has signed in.
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore/lite'
import { EMULATOR, emulated, POLICY_VERSION } from './config.ts'
import { app, auth, reload } from './firebase.ts'
import { same, toShared, type Shared } from './merge.ts'

const database = getFirestore(app)
if (emulated()) connectFirestoreEmulator(database, '127.0.0.1', EMULATOR.firestore)
const documentOf = (uid: string) => doc(database, 'users', uid)

// Reads the document, lets `change` decide what it should hold, and writes that if it differs.
export const exchange = (uid: string, change: (remote: Shared | null) => Shared) =>
  runTransaction(database, async (transaction) => {
    const found = await transaction.get(documentOf(uid))
    const remote = found.exists() ? toShared(found.data()) : null
    // Without a document the account is new, or it was deleted on another device. Firestore accepts
    // the token of a deleted account for up to an hour, so ask before anything is written again.
    // Firebase signs out here when the account is gone.
    if (!remote)
      await reload(auth.currentUser!).catch((error) => {
        // Firestore takes errors of Firebase for its own, so it gets a plain one.
        throw Error('The account could not be confirmed', { cause: error })
      })
    const next = change(remote)
    if (!remote || !same(remote, next)) transaction.set(documentOf(uid), { ...next, updatedAt: serverTimestamp() })
    return next
  })
const consentOf = (uid: string) => doc(database, 'consents', uid)
// The law asks for proof of who agreed to what, and when. The time comes from the server.
export async function recordConsent(uid: string) {
  const known = await getDoc(consentOf(uid))
  if (known.data()?.version !== POLICY_VERSION) await setDoc(consentOf(uid), { version: POLICY_VERSION, at: serverTimestamp() })
}
export async function erase(uid: string) {
  await deleteDoc(documentOf(uid))
  await deleteDoc(consentOf(uid)).catch((error) => {
    // Rules from before there were consents know of none, and must not keep an account from leaving.
    if (error.code !== 'permission-denied') throw error
  })
}
