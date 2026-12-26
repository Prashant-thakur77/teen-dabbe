import { expect, test } from 'vitest'
import { fromBase64, fromUrlSafe, toBase64, toUrlSafe } from '../../worker/bytes.ts'

const sound = new Uint8Array(100_003).map((_, i) => (i * 7919) >> 3)

test('a sound comes back the same from its text form', () => {
  expect(toBase64(sound).slice(0, 8)).toBe(btoa(String.fromCharCode(...sound.subarray(0, 6))))
  expect(fromBase64(toBase64(sound))).toEqual(sound)
  expect(fromUrlSafe(toUrlSafe(sound))).toEqual(sound)
})

test('the slow way for Node gives the same text as the built-in one', () => {
  const bare = Object.assign(sound.slice(), { toBase64: undefined })
  expect(toBase64(bare)).toBe(toBase64(sound))
})

test('the runtime has the built-in one', () => {
  expect(typeof (sound as { toBase64?: unknown }).toBase64).toBe('function')
})
