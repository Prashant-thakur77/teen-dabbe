import type { Stroke } from './types.ts'

const KINDS = 5
/** Every crayon but the black one, which is left for whatever she sees in it. */
const COLOURS = [1, 2, 3, 4, 5]
const TURN = Math.PI * 2

/** The path of one scribble, from its start (0) to its end (1), around the middle of the paper. */
function path(kind: number, a: number, b: number): (t: number) => [number, number] {
  switch (kind) {
    // A lump that nearly closes.
    case 0: return (t) => {
      const w = t * TURN * 1.03
      const r = 235 + 46 * Math.sin(2 * w + a * 6) + 34 * Math.sin(3 * w + b * 6)
      return [r * Math.cos(w), r * Math.sin(w)]
    }
    // A snail.
    case 1: return (t) => {
      const w = t * TURN * (1.9 + a * 0.5) + b * 6
      const r = 40 + 230 * t
      return [r * Math.cos(w), r * 0.92 * Math.sin(w)]
    }
    // Hills in a row.
    case 2: return (t) => [-330 + 660 * t, -40 + (130 + 60 * a) * Math.cos(t * TURN * (1.5 + b)) + 60 * t]
    // A loop with two ends, like a ribbon.
    case 3: return (t) => {
      const w = -0.6 + t * (TURN + 1.2)
      return [(210 + 60 * a) * Math.sin(w) * (0.7 + 0.5 * t), 260 * Math.cos(w * (1 + 0.12 * b)) - 60 * t]
    }
    // One large eight, lying down.
    default: return (t) => {
      const w = t * TURN + a
      return [310 * Math.sin(w), (150 + 60 * b) * Math.sin(2 * w)]
    }
  }
}

/** One loose line to begin with. The same number always gives the same line, and neighbours never look alike. */
export function scribble(seed: number): Stroke {
  const n = Math.abs(Math.floor(seed))
  const part = (k: number) => ((Math.sin((n + 1) * k) * 43758.5453) % 1 + 1) % 1
  const at = path(n % KINDS, part(12.9898), part(78.233))
  const lean = (part(37.719) - 0.5) * 0.9
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)]
  const inside = (v: number) => Math.round(Math.min(930, Math.max(70, v)))
  const p = Array.from({ length: 49 }, (_, i) => at(i / 48)).flatMap(([x, y]) => [inside(500 + x * cos - y * sin), inside(510 + x * sin + y * cos)])
  return { c: COLOURS[n % COLOURS.length]!, w: 15, p }
}
