import { describe, expect, it } from 'vitest'
import { act, likelyMouth } from '../../shared/acting.ts'
import { boundsOf } from '../../shared/figures.ts'
import { pose, standing } from '../../shared/motion.ts'
import { FACES, type Stroke } from '../../shared/types.ts'

const line = (c: number, ...p: number[]): Stroke => ({ c, w: 13, p })
const round = (c: number, x: number, y: number, r: number) => line(c, ...Array.from({ length: 30 }, (_, i) => [x + r * Math.cos(i / 4.6), y + r * Math.sin(i / 4.6)]).flat())
const head = round(1, 500, 280, 110)
const eyes = [line(1, 460, 250, 462, 252), line(1, 540, 250, 542, 252)]
const smile = line(1, 450, 320, 500, 340, 550, 320)
const body = [line(1, 500, 390, 500, 680), line(1, 380, 480, 620, 480), line(1, 500, 680, 400, 880), line(1, 500, 680, 600, 880)]
const man = [head, ...eyes, smile, ...body]
const mouth = { x: 500, y: 330 }

describe('a child’s own drawing in its feeling', () => {
  it('keeps every line of hers but the small one she drew for a mouth', () => {
    for (const face of FACES) {
      const { drawing, marks } = act({ strokes: man }, mouth, face)
      const hers = drawing.strokes.slice(0, -marks)
      expect(marks).toBeGreaterThan(2)
      expect(hers).not.toContain(smile)
      for (const s of [head, ...body]) expect(hers).toContain(s)
      if (face !== 'laugh') for (const s of eyes) expect(hers).toContain(s)
    }
    expect(man).toHaveLength(8)
  })
  it('draws with her crayon, and looks different for each feeling', () => {
    const looks = FACES.map((f) => act({ strokes: man }, mouth, f)).map(({ drawing, marks }) => drawing.strokes.slice(-marks))
    for (const l of looks) expect(l[0]!.c).toBe(1)
    expect(new Set(looks.map((l) => JSON.stringify(l))).size).toBe(4)
  })
  it('makes the face as big as the head it is on', () => {
    const wide = (strokes: Stroke[], at: { x: number; y: number }) => {
      const { drawing, marks } = act({ strokes }, at, 'laugh')
      return boundsOf(drawing.strokes.slice(-marks)).w
    }
    const big = [round(4, 500, 500, 330), line(4, 360, 640, 500, 700, 650, 630)]
    expect(wide(big, { x: 500, y: 680 })).toBeGreaterThan(wide(man, mouth) * 2)
  })
  it('leaves a photo of paper and an empty sheet alone', () => {
    expect(act({ strokes: [], image: 'data:,' }, mouth, 'sad').marks).toBe(0)
    expect(act({ strokes: [] }, mouth, 'sad').marks).toBe(0)
  })
  it('finds the mouth by itself on a drawing nobody has touched', () => {
    expect(likelyMouth(man)).toEqual({ x: 500, y: 330 })
    const bare = likelyMouth([round(0, 500, 250, 80), line(0, 500, 330, 500, 700)])
    expect(bare.y).toBeGreaterThan(250)
    expect(bare.y).toBeLessThan(330)
  })
  it('is not led astray by a house or a bubble around the figure, by whiskers or by a beard', () => {
    const box = line(0, 200, 60, 800, 60, 800, 900, 200, 900, 200, 60)
    const house = { ...box, p: [200, 60, 400, 60, 600, 60, 800, 60, 800, 300, 800, 600, 800, 900, 500, 900, 200, 900, 200, 500, 200, 60] }
    for (const around of [house, round(0, 500, 450, 440)]) for (const list of [[around, ...man], [...man, around]]) expect(likelyMouth(list)).toEqual({ x: 500, y: 330 })
    const whiskers = [line(0, 390, 325, 460, 335), line(0, 390, 350, 460, 345), line(0, 540, 335, 610, 325), line(0, 540, 345, 610, 350)]
    expect(likelyMouth([...man, ...whiskers])).toEqual({ x: 500, y: 330 })
    const beard = [line(0, 470, 350, 468, 385), line(0, 500, 352, 500, 388), line(0, 530, 350, 532, 385)]
    expect(likelyMouth([...man, ...beard])).toEqual({ x: 500, y: 330 })
    const { drawing } = act({ strokes: [...man, ...beard] }, { x: 500, y: 330 }, 'sad')
    for (const s of beard) expect(drawing.strokes).toContain(s)
  })
  it('does not fall over a line without a single point', () => {
    expect(act({ strokes: [{ c: 0, w: 8, p: [] }] }, mouth, 'sad').marks).toBe(0)
  })
  it('stands in its feeling when the line is over', () => {
    const rest = pose(null, 0, 0)
    expect(standing(rest, 'angry', false).sx).toBeGreaterThan(1)
    expect(standing(rest, 'whisper', false).sx).toBeLessThan(0.9)
    expect(standing(rest, 'sad', false).turn).toBeLessThan(0)
    const speaking = pose('sad', 0.5, 1)
    expect(standing(speaking, 'sad', true)).toEqual(speaking)
  })
})
