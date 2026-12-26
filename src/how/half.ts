import { STROKES } from '../../shared/drawings.ts'
import type { Drawing, Stroke } from '../../shared/types.ts'

const KING = STROKES.king
const shirt = KING[0]!
/** So much of the red shirt is scribbled in. */
const done = shirt.p.slice(0, 2 * Math.round(shirt.p.length * 0.29))
const [x, y] = [done.at(-2)!, done.at(-1)!]
const to = (from: number, far: number): number[] => [x + from * 0.62, y - from * 0.78, x + far * 0.62, y - far * 0.78].map(Math.round)

/** A red crayon, its tip where the scribble stops: wax, two dark bands on its paper, a dark end. */
const CRAYON: Stroke[] = [
  { c: 1, w: 24, p: to(2, 40) },
  { c: 1, w: 58, p: to(56, 290) },
  { c: 0, w: 60, p: to(92, 94) },
  { c: 1, w: 58, p: to(112, 114) },
  { c: 0, w: 60, p: to(262, 264) },
  { c: 1, w: 58, p: to(284, 290) },
]

/** The king while she is still at it: crown, head and coat are there, half the red, no arms and no legs yet. */
export const HALF_KING: Drawing = { strokes: [{ ...shirt, p: done }, ...KING.slice(1, 14), ...CRAYON] }
