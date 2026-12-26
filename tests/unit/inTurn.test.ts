import { afterEach, expect, it, vi } from 'vitest'
import { inTurn } from '../../src/stage/inTurn.ts'

afterEach(() => vi.unstubAllGlobals())

it('lets figures that draw at the same time take turns, one stroke in each frame', () => {
  const frames: (() => void)[] = []
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f))
  const drawn: string[] = []
  for (const who of ['Mithi', 'cat', 'grandfather']) inTurn(() => drawn.push(who))
  expect(drawn).toEqual([])
  expect(frames).toHaveLength(1)
  frames.shift()!()
  expect(drawn).toEqual(['Mithi'])
  while (frames.length) frames.shift()!()
  expect(drawn).toEqual(['Mithi', 'cat', 'grandfather'])
  inTurn(() => drawn.push('king'))
  frames.shift()!()
  expect(drawn.at(-1)).toBe('king')
  expect(frames).toEqual([])
})
