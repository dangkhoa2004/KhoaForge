import assert from 'node:assert/strict'
import { test } from 'node:test'
import { merge, same, toShared, type Shared } from '../../src/lib/account/merge.ts'

const state = (likes: string[], saves: string[] = [], prefs: object = {}): Shared => toShared({ likes, saves, prefs })

test('the first device fills an empty account', () => {
  const local = state(['a'], ['b'], { name: 'An' })
  assert.deepEqual(merge(null, local, null), local)
})
test('the first sign-in adds lists and takes the preferences of the account', () => {
  const merged = merge(null, state(['a', 'b'], ['x'], { name: 'Here', theme: 'ocean' }), state(['b', 'c'], [], { name: 'There', theme: 'light' }))
  assert.deepEqual([merged.likes, merged.saves, merged.prefs.name, merged.prefs.theme], [['b', 'c', 'a'], ['x'], 'There', 'light'])
})
test('later changes of both devices survive, removals too', () => {
  const base = state(['a', 'b', 'c'], [], { name: 'An', role: 'Dev' })
  const here = state(['a', 'c', 'd'], [], { name: 'Bình', role: 'Dev' })
  const there = state(['b', 'c', 'e'], [], { name: 'An', role: 'Designer' })
  const merged = merge(base, here, there)
  assert.deepEqual(merged.likes, ['c', 'e', 'd'])
  assert.deepEqual([merged.prefs.name, merged.prefs.role], ['Bình', 'Designer'])
})
test('a second account on the same device gets only what is new', () => {
  const first = state(['a', 'b'], [], { name: 'An' })
  const merged = merge(first, state(['b', 'z'], [], { name: 'An' }), state(['a', 'q'], [], { name: 'Chi' }), false)
  assert.deepEqual([merged.likes, merged.prefs.name], [['a', 'q', 'z'], 'Chi'])
})
test('merging again changes nothing', () => {
  const base = state(['a'], ['b'], { name: 'An' })
  assert(same(merge(base, base, base), base))
})
test('data from outside is brought into form, and own designs stay on the device', () => {
  const shared = toShared({ likes: ['a', 'a', 5, 'local-x', 'y'.repeat(200)], saves: 'no', prefs: { name: 7, size: 'huge', bio: 'b'.repeat(999), lite: 'on', extra: 1 }, more: 1 })
  assert.deepEqual(Object.keys(shared), ['prefs', 'likes', 'saves'])
  assert.deepEqual([shared.likes, shared.saves, shared.prefs.size, shared.prefs.bio.length], [['a'], [], 'desktop', 200])
  assert.deepEqual(Object.keys(shared.prefs), ['name', 'role', 'bio', 'theme', 'size', 'reduce'])
})
