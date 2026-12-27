import { describe, expect, it } from 'vitest'
import { boundsOf } from '../../shared/figures.ts'
import { scribble } from '../../shared/scribble.ts'
import { LIMITS } from '../../shared/types.ts'

describe('a scribble to start from', () => {
  const many = Array.from({ length: 200 }, (_, n) => scribble(n))
  it('is one line on the paper, large enough to draw in', () => {
    for (const s of many) {
      const b = boundsOf([s])
      expect(Math.min(...s.p)).toBeGreaterThanOrEqual(70)
      expect(Math.max(...s.p)).toBeLessThanOrEqual(930)
      expect(Math.max(b.w, b.h)).toBeGreaterThan(300)
      expect(s.p.every(Number.isInteger)).toBe(true)
      expect(s.p.length / 2).toBeLessThan(LIMITS.points / 10)
    }
  })
  it('is the same for the same number, another one for the next, and never black', () => {
    expect(scribble(41)).toEqual(scribble(41))
    expect(new Set(many.map((s) => s.p.join())).size).toBe(many.length)
    many.forEach((s, n) => n && expect(s.c).not.toBe(many[n - 1]!.c))
    expect(many.some((s) => s.c === 0)).toBe(false)
  })
})
