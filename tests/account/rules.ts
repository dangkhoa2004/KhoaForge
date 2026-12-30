// Asks the Firestore emulator directly, the way an attacker without our code would.
import assert from 'node:assert/strict'
import { EMULATOR } from '../../src/lib/account/config.ts'
import { test } from '../browser/harness.ts'

const ROOT = `http://127.0.0.1:${EMULATOR.firestore}/v1/projects/demo-khoaforge/databases/(default)/documents`
const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
// The emulator accepts tokens without a signature.
const token = (uid: string) => `${encode({ alg: 'none' })}.${encode({ sub: uid, user_id: uid, iat: 0, aud: 'demo-khoaforge', iss: 'https://securetoken.google.com/demo-khoaforge' })}.`
const headers = (uid?: string): HeadersInit => (uid ? { authorization: 'Bearer ' + token(uid) } : {})
const text = (stringValue: string) => ({ stringValue })
const list = (values: string[]) => ({ arrayValue: { values: values.map(text) } })
const PREFS = { name: text('An'), role: text(''), bio: text(''), theme: text('dark'), size: text('desktop'), reduce: { booleanValue: false } }
const FIELDS = { likes: list(['a']), saves: list([]), prefs: { mapValue: { fields: PREFS } } }
async function write(uid: string | undefined, target: string, fields: object = FIELDS, time = true, field = 'updatedAt') {
  const response = await fetch(ROOT + ':commit', {
    method: 'POST',
    headers: headers(uid),
    body: JSON.stringify({ writes: [{ update: { name: `projects/demo-khoaforge/databases/(default)/documents/${target}`, fields }, updateTransforms: time ? [{ fieldPath: field, setToServerValue: 'REQUEST_TIME' }] : [] }] }),
  })
  return response.status
}
const read = async (uid: string | undefined, target: string) => (await fetch(`${ROOT}/${target}`, { headers: headers(uid) })).status

test('rules: an account reaches its own document only, and only in the expected form', async () => {
  assert.equal(await write('ann', 'users/ann'), 200)
  assert.equal(await read('ann', 'users/ann'), 200)
  for (const uid of ['bob', undefined]) {
    assert.equal(await read(uid, 'users/ann'), 403)
    assert.equal(await write(uid, 'users/ann'), 403)
    assert.equal((await fetch(`${ROOT}/users/ann`, { method: 'DELETE', headers: headers(uid) })).status, 403)
  }
  assert.equal(await read('ann', 'users'), 403, 'a list of all accounts')
  assert.equal(await write('ann', 'other/ann'), 403)
  assert.equal(await write('ann', 'users/ann/more/one'), 403)
  // A search over all collections of that name, instead of a list of one.
  for (const collectionId of ['users', 'consents'])
    for (const allDescendants of [false, true])
      for (const uid of ['bob', undefined]) {
        const response = await fetch(ROOT + ':runQuery', { method: 'POST', headers: headers(uid), body: JSON.stringify({ structuredQuery: { from: [{ collectionId, allDescendants }] } }) })
        assert.equal(response.status, 403, 'a search in ' + collectionId)
      }
  const prefs = (part: object) => ({ ...FIELDS, prefs: { mapValue: { fields: { ...PREFS, ...part } } } })
  const wrong: [string, object][] = [
    ['another field', { ...FIELDS, admin: { booleanValue: true } }],
    ['another preference', prefs({ admin: { booleanValue: true } })],
    ['a missing list', { likes: FIELDS.likes, prefs: FIELDS.prefs }],
    ['a long list', { ...FIELDS, likes: list(Array(1001).fill('a')) }],
    ['a list of long texts', { ...FIELDS, saves: list(Array(200).fill('a'.repeat(1000))) }],
    ['a list of other things', { ...FIELDS, saves: { arrayValue: { values: [{ mapValue: { fields: { a: text('b') } } }] } } }],
    ['a long name', prefs({ name: text('a'.repeat(61)) })],
    ['a long text', prefs({ bio: text('a'.repeat(201)) })],
    ['an unknown size', prefs({ size: text('huge') })],
    ['a wrong type', prefs({ reduce: text('yes') })],
  ]
  for (const [name, fields] of wrong) assert.equal(await write('ann', 'users/ann', fields), 403, name)
  assert.equal(await write('ann', 'users/ann', FIELDS, false), 403, 'no time')
  assert.equal((await fetch(`${ROOT}/users/ann`, { method: 'DELETE', headers: headers('ann') })).status, 200)

  const consent = (uid: string | undefined, target: string, version = '2026-12-30', more = {}, field = 'at') => write(uid, target, { version: text(version), ...more }, true, field)
  assert.equal(await consent('ann', 'consents/ann'), 200)
  assert.equal(await consent('bob', 'consents/ann'), 403)
  assert.equal(await read('bob', 'consents/ann'), 403)
  assert.equal(await consent('ann', 'consents/ann', 'long'.repeat(9)), 403)
  assert.equal(await consent('ann', 'consents/ann', undefined, { admin: text('yes') }), 403)
  assert.equal(await consent('ann', 'consents/ann', undefined, {}, 'updatedAt'), 403)
})
