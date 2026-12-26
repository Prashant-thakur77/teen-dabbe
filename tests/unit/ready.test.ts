import { describe, expect, it } from 'vitest'
import { DRAWINGS } from '../../shared/drawings.ts'
import { readyFigure } from '../../src/stage/useBody.ts'

const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T

describe('a ready drawing', () => {
  it('is known again after it went through the server', () => {
    expect(readyFigure(copy(DRAWINGS.king))).toBe('king')
    expect(readyFigure(copy(DRAWINGS.elephant))).toBe('elephant')
  })
  it('is hers as soon as she adds or takes away one stroke', () => {
    const more = copy(DRAWINGS.cat)
    more.strokes.push({ c: 1, w: 13, p: [10, 10, 40, 40] })
    expect(readyFigure(more)).toBeNull()
    expect(readyFigure({ strokes: copy(DRAWINGS.cat).strokes.slice(1) })).toBeNull()
  })
  it('is never a photo or bare paper', () => {
    expect(readyFigure({ ...copy(DRAWINGS.king), image: 'data:image/webp;base64,AA' })).toBeNull()
    expect(readyFigure({ strokes: [] })).toBeNull()
  })
})
