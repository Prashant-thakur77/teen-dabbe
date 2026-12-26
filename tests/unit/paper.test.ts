import { expect, test } from 'vitest'
import { bodyOf } from '../../src/stage/body.ts'

const SIZE = 60

/** The outline of a square from `a` to `b`, with a gap of `gap` dots in its top side. */
function square(a: number, b: number, gap = 0): Uint8Array {
  const ink = new Uint8Array(SIZE * SIZE)
  for (let k = a; k <= b; k++) for (const [x, y] of [[k, a], [k, b], [a, k], [b, k]] as const) ink[y * SIZE + x] = 1
  for (let k = 0; k < gap; k++) ink[a * SIZE + 28 + k] = 0
  return ink
}
const at = (body: Uint8Array, x: number, y: number) => body[y * SIZE + x]

test('what a line closes in is paper, and the sheet around it is not', () => {
  const body = bodyOf(square(15, 45), SIZE)
  expect(at(body, 30, 30)).toBe(1)
  for (const [x, y] of [[5, 5], [30, 5], [55, 30], [12, 30], [48, 30]] as const) expect(at(body, x, y)).toBe(0)
})

test('a small gap in a child’s line still closes it, a wide one does not', () => {
  expect(at(bodyOf(square(15, 45, 4), SIZE), 30, 30)).toBe(1)
  expect(at(bodyOf(square(15, 45, 9), SIZE), 30, 30)).toBe(0)
})

test('a drawing that closes nothing gets no paper', () => {
  const ink = new Uint8Array(SIZE * SIZE)
  for (let x = 10; x < 50; x++) ink[30 * SIZE + x] = 1
  expect(bodyOf(ink, SIZE).some(Boolean)).toBe(false)
  expect(bodyOf(new Uint8Array(SIZE * SIZE), SIZE).some(Boolean)).toBe(false)
})
