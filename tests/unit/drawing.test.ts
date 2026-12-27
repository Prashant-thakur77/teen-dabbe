import { describe, expect, it } from 'vitest'
import { actorsIn, boundsOf, figureAt, groupStrokes, oneOfEach } from '../../shared/figures.ts'
import { pose } from '../../shared/motion.ts'
import { FACES, type Stroke } from '../../shared/types.ts'
import { figureInPicture } from '../../src/stage/split.ts'

const line = (...p: number[]): Stroke => ({ c: 0, w: 10, p })
const circle = (x: number, y: number, r: number): Stroke =>
  line(...Array.from({ length: 25 }, (_, i) => [x + r * Math.cos(i / 4), y + r * Math.sin(i / 4)]).flat())

describe('which strokes are the figure', () => {
  const king = [circle(250, 300, 90), line(250, 395, 250, 640), line(150, 500, 350, 500)]
  const cat = [circle(750, 600, 70), line(750, 690, 750, 800)]

  it('keeps two figures apart', () => {
    const g = groupStrokes([...king, ...cat])
    expect(new Set(g.slice(0, 3)).size).toBe(1)
    expect(new Set(g.slice(3)).size).toBe(1)
    expect(g[0]).not.toBe(g[3])
  })
  it('picks the one she touched, even a little off', () => {
    expect(figureAt([...king, ...cat], { x: 760, y: 560 })).toEqual([3, 4])
    expect(figureAt([...king, ...cat], { x: 420, y: 300 })).toEqual([0, 1, 2])
  })
  it('is nothing on bare paper', () => {
    expect(figureAt([circle(100, 100, 50)], { x: 900, y: 900 })).toEqual([])
    expect(figureAt([], { x: 5, y: 5 })).toEqual([])
  })
  it('joins figures that a line connects, even a line with only two points', () => {
    const joined = [...king, ...cat, line(340, 500, 690, 600)]
    expect(new Set(groupStrokes(joined)).size).toBe(1)
  })
  it('takes a hat that hovers over the figure along, and leaves the sun in the corner where it is', () => {
    const many = Array.from({ length: 12 }, () => circle(400, 400, 150))
    const [hat, sun] = [line(330, 218, 470, 218), line(900, 60, 920, 60)]
    expect(figureAt([...many, hat, sun], { x: 400, y: 250 })).toEqual([...many.keys(), 12])
  })
  it('measures', () => {
    expect(boundsOf([line(100, 200, 300, 600)])).toEqual({ x: 95, y: 195, w: 210, h: 410 })
  })
})

describe('who can come back in a later box', () => {
  const king = [circle(250, 300, 90), line(250, 395, 250, 640), line(150, 500, 350, 500)]
  const tree = [circle(750, 600, 200), line(750, 690, 750, 990)]
  const mouth = { x: 250, y: 330 }

  it('brings the one who talked, without the tree beside him', () => {
    expect(actorsIn([{ drawing: { strokes: [...king, ...tree] }, mouth, voice: 'raja' }])).toEqual([{ drawing: { strokes: king }, mouth, voice: 'raja' }])
  })
  it('names each of them once, and nobody who never talked', () => {
    const twice = { drawing: { strokes: king }, mouth }
    expect(actorsIn([twice, twice, { drawing: { strokes: tree } }, { drawing: { strokes: [] }, mouth }])).toHaveLength(1)
  })
  it('keeps a figure cut out of a photo whole', () => {
    const photo = { drawing: { strokes: [], image: 'data:image/png;base64,AA' }, mouth }
    expect(actorsIn([photo])).toEqual([photo])
  })
})

describe('motion', () => {
  it('stands still in silence before the guess', () => {
    expect(pose(null, 0, 3)).toEqual({ dx: 0, dy: -0, sx: 1, sy: 1, turn: 0, bold: 0 })
  })
  it('depends on loudness alone before the guess', () => {
    expect(pose(null, 0.5, 0.1)).toEqual(pose(null, 0.5, 9.7))
  })
  it('is different for each face after it', () => {
    const seen = FACES.map((f) => JSON.stringify(pose(f, 0.7, 0.4)))
    expect(new Set(seen).size).toBe(4)
  })
  it('does not shake for people who asked for less motion', () => {
    for (const f of [null, ...FACES]) expect(pose(f, 1, 0.3, true)).toEqual({ dx: 0, dy: 0, sx: 1, sy: 1, turn: 0, bold: 5 })
  })
})

describe('a touch on the face', () => {
  const ring = (cx: number, cy: number, rx: number, ry: number): Stroke => ({
    c: 0, w: 13, p: Array.from({ length: 41 }, (_, i) => [cx + rx * Math.cos((i / 20) * Math.PI), cy + ry * Math.sin((i / 20) * Math.PI)]).flat(),
  })
  const bar = (x0: number, y0: number, x1: number, y1: number): Stroke => ({ c: 0, w: 13, p: [x0, y0, x1, y1] })
  const man = (x: number): Stroke[] => [
    ring(x, 380, 150, 150), bar(x, 530, x, 760), bar(x - 50, 340, x - 45, 355), bar(x + 50, 340, x + 55, 355), bar(x - 60, 455, x + 60, 455),
  ]

  it('moves the whole man when his mouth or his eye is touched', () => {
    const drawing = [...man(250), ring(800, 200, 90, 90)]
    expect(figureAt(drawing, { x: 250, y: 455 })).toEqual([0, 1, 2, 3, 4])
    expect(figureAt(drawing, { x: 200, y: 345 })).toEqual([0, 1, 2, 3, 4])
  })

  it('keeps two men apart', () => {
    const drawing = [...man(230), ...man(770)]
    expect(figureAt(drawing, { x: 230, y: 455 })).toEqual([0, 1, 2, 3, 4])
    expect(figureAt(drawing, { x: 770, y: 455 })).toEqual([5, 6, 7, 8, 9])
  })

  it('does not take the house along with the man who stands in it', () => {
    const house: Stroke = { c: 1, w: 13, p: [60, 60, 940, 60, 940, 940, 60, 940, 60, 60] }
    expect(figureAt([house, ...man(500)], { x: 500, y: 455 })).toEqual([1, 2, 3, 4, 5])
  })
})

describe('a touch on a photographed drawing', () => {
  const size = 100
  /** Two outlined heads with eyes inside, and a sun. */
  const ink = new Uint8Array(size * size)
  const ringAt = (cx: number, cy: number, r: number) => {
    for (let a = 0; a < 400; a++) ink[Math.round(cy + r * Math.sin(a / 60)) * size + Math.round(cx + r * Math.cos(a / 60))] = 1
  }
  const spot = (x: number, y: number) => (ink[y * size + x] = 1)
  ringAt(25, 60, 18)
  spot(20, 55); spot(30, 55)
  ringAt(72, 60, 18)
  spot(67, 55); spot(77, 55)
  ringAt(50, 12, 8)
  const has = (mask: Uint8Array, x: number, y: number) => mask[y * size + x] === 1

  it('takes the whole head when an eye is touched, and leaves the others', () => {
    const mine = figureInPicture(ink, size, { x: 200, y: 550 })
    expect([has(mine, 20, 55), has(mine, 30, 55), has(mine, 7, 60)]).toEqual([true, true, true])
    expect([has(mine, 72, 42), has(mine, 67, 55), has(mine, 50, 4)]).toEqual([false, false, false])
  })
  it('takes the nearest figure when bare paper is touched', () => {
    expect(has(figureInPicture(ink, size, { x: 510, y: 130 }), 50, 4)).toBe(true)
  })
  it('is nothing on an empty sheet', () => {
    expect(figureInPicture(new Uint8Array(size * size), size, { x: 5, y: 5 }).some(Boolean)).toBe(false)
  })
})

describe('one of each', () => {
  it('leaves out the same king with something added, and keeps the others', () => {
    const line = (n: number) => ({ c: 0, w: 13, p: [n, n, n + 40, n + 9] })
    const king = { drawing: { strokes: [1, 2, 3, 4, 5].map(line) } }
    const withMango = { drawing: { strokes: [1, 2, 3, 4, 5, 60, 70].map(line) } }
    const cat = { drawing: { strokes: [1, 200, 300, 400].map(line) } }
    const photo = { drawing: { strokes: [], image: 'data:image/png;base64,AAAA' } }
    expect(oneOfEach([king, withMango, cat, photo, photo])).toEqual([king, cat, photo, photo])
  })
})
