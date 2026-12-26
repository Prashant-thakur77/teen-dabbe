import { DRAWINGS } from '../../shared/drawings.ts'
import type { Stroke } from '../../shared/types.ts'
import type { Picture } from '../stage/Crayon.tsx'

export type What = 'drawing' | 'tape' | 'words' | 'face' | 'guesses' | 'names' | 'count'
/** Held for good, closed in a letter until he has guessed, only after a tick, or thrown away. */
export type How = 'yes' | 'later' | 'ask' | 'gone'

const [BLACK, RED, ORANGE, GREEN, BLUE, , PAPER, LETTER] = [0, 1, 2, 3, 4, 5, 6, 7]
const PEN = 17

/** A line through these corners, as a hand that is not quite steady draws it. */
function hand(c: number, p: number[], w = PEN): Stroke {
  const out: number[] = []
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [x, y, x2, y2] = p.slice(i, i + 4) as [number, number, number, number]
    const parts = Math.max(1, Math.round(Math.hypot(x2 - x, y2 - y) / 34))
    for (let n = 0; n < parts; n++) out.push(x + ((x2 - x) * n) / parts + 3 * Math.sin(i * 5 + n * 2.3), y + ((y2 - y) * n) / parts + 3 * Math.cos(i * 3 + n * 1.9))
  }
  return { c, w, p: [...out, ...p.slice(-2)] }
}
/** A shape: what fills it, then its edge. */
const shape = (fill: number, p: number[]): Stroke[] => [{ c: fill, w: 0, p }, hand(BLACK, [...p, p[0]!, p[1]!])]
/** To and fro with the side of a crayon. */
const rubbed = (c: number, x: number, y: number, w: number, h: number, rows = 4): Stroke => ({
  c, w: (h / rows) * 0.86, p: Array.from({ length: rows * 2 }, (_, i) => [x + ((i + 1) & 2 ? w : 0), y + (h * (i / 2 + 0.25)) / rows]).flat(),
})
const placed = (s: Stroke[], k: number, x: number, y: number, pen = k): Stroke[] => s.map((o) => ({ ...o, w: o.w * pen, p: o.p.map((v, i) => v * k + (i % 2 ? y : x)) }))

const sheet = (inside: Stroke[]) => [...shape(PAPER, [34, 26, 262, 18, 270, 274, 40, 282]), ...inside]
const wheel = (x: number): Stroke => ({ c: BLACK, w: 26, p: [x, 146, x + 2, 148] })

const THINGS: Record<What, Stroke[]> = {
  drawing: sheet(placed(DRAWINGS.king.strokes, 0.28, 12, 6, 0.52)),
  tape: [...shape(PAPER, [18, 62, 284, 54, 288, 232, 24, 240]), rubbed(RED, 40, 74, 224, 146, 5), ...shape(PAPER, [66, 108, 236, 104, 240, 184, 70, 188]), wheel(112), wheel(192)],
  words: shape(PAPER, [12, 44, 284, 32, 290, 254, 18, 266]),
  face: [],
  guesses: sheet(placed(DRAWINGS.elephant.strokes, 0.25, 26, 18, 0.56)),
  names: [...shape(PAPER, [14, 152, 84, 70, 288, 62, 292, 236, 90, 242]), { c: ORANGE, w: 34, p: [74, 152, 76, 154] }, hand(BLUE, [126, 130, 150, 108, 166, 140, 192, 108, 208, 138, 246, 116], 15), hand(BLUE, [130, 190, 238, 184], 15)],
  count: [hand(BLACK, [58, 60, 66, 232], 20), hand(BLACK, [112, 54, 116, 234], 20), hand(BLACK, [168, 58, 170, 230], 20), hand(BLACK, [222, 52, 228, 232], 20), hand(RED, [20, 206, 270, 88], 20)],
}
const letter: Stroke[] = [...shape(LETTER, [12, 136, 288, 130, 292, 286, 16, 292]), hand(BLACK, [14, 138, 150, 226, 288, 132]), ...shape(PAPER, [226, 210, 276, 208, 278, 266, 228, 268]).slice(0, 1), rubbed(RED, 232, 214, 40, 48, 3)]
const box: Stroke[] = [...shape(PAPER, [170, 170, 282, 166, 286, 282, 174, 286]), hand(GREEN, [194, 222, 222, 258, 280, 150], 24)]
const bin: Stroke[] = [...shape(PAPER, [30, 214, 272, 208, 244, 408, 60, 412]), rubbed(ORANGE, 68, 234, 164, 160, 5), hand(BLACK, [112, 252, 120, 376], 14), hand(BLACK, [186, 250, 180, 376], 14), hand(BLACK, [14, 212, 288, 206], 20)]
const turned = (s: Stroke[], by: number, k: number, x: number, y: number): Stroke[] => placed(s.map((o) => ({ ...o, p: o.p.map((v, i) => i % 2 ? o.p[i - 1]! * Math.sin(by) + v * Math.cos(by) : v * Math.cos(by) - o.p[i + 1]! * Math.sin(by)) })), k, x, y)

const made = new Map<string, Picture>()
/** The thing as the same hand would draw it, and what holds it. */
export function picture(what: What, how: How): Picture {
  const key = what + how
  const it = THINGS[what]
  if (!made.has(key)) made.set(key, {
    w: 300, h: how === 'gone' ? 420 : 300, ground: '#cfe2f3', floor: ['transparent', 0],
    strokes: how === 'later' ? [...placed(it, 0.8, 30, -4, 1), ...letter] : how === 'ask' ? [...placed(it, 0.86, -4, -14, 1), ...box] : how === 'gone' ? [...turned(it, 0.24, 0.8, 70, 26), ...bin] : it,
  })
  return made.get(key)!
}
