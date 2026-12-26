import { expect, test } from 'vitest'
import { BODIES } from '../../shared/bodies.ts'
import { FACES } from '../../shared/types.ts'

const FIGURES = ['king', 'cat', 'elephant'] as const

test('every figure of the ear game has a body for every feeling, and no two are the same', () => {
  const seen = new Set<string>()
  for (const figure of FIGURES) for (const face of FACES) {
    const { drawing, mouth } = BODIES[figure][face]
    seen.add(JSON.stringify(drawing.strokes))
    expect(drawing.strokes.length).toBeGreaterThan(15)
    for (const s of drawing.strokes) for (const v of s.p) expect(v >= 0 && v <= 1000).toBe(true)
    // The mouth lies on the drawing, because the marks of the voice start there.
    const near = drawing.strokes.some((s) => s.p.some((x, i) => i % 2 === 0 && Math.hypot(x - mouth.x, s.p[i + 1]! - mouth.y) < 60))
    expect(near, `${figure} ${face}`).toBe(true)
  }
  expect(seen.size).toBe(FIGURES.length * FACES.length)
})
