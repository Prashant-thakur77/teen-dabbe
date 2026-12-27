import { faceOn, type Acting, type Features } from '../../shared/acting.ts'
import type { Drawing, Face, Point } from '../../shared/types.ts'
import { CRAYONS } from './colours.ts'
import { figureInPicture } from './split.ts'

/** A drawing from paper has no lines to count, only ink. This finds the lines again, so that it can make a face like any other. */

const SIZE = 300

type Part = { x0: number; y0: number; x1: number; y1: number; dots: number }
type Lines = { /** The part each dot belongs to, from 1. */ of: Int32Array; parts: Part[] }

/** Ink that touches, or nearly, is one line. */
function linesIn(ink: Uint8Array, size: number): Lines {
  const of = new Int32Array(size * size)
  const parts: Part[] = []
  for (let start = 0; start < ink.length; start++) {
    if (!ink[start] || of[start]) continue
    const part = { x0: size, y0: size, x1: 0, y1: 0, dots: 0 }
    const todo = [start]
    of[start] = parts.length + 1
    while (todo.length) {
      const at = todo.pop()!
      const x = at % size
      const y = (at - x) / size
      part.x0 = Math.min(part.x0, x); part.x1 = Math.max(part.x1, x); part.y0 = Math.min(part.y0, y); part.y1 = Math.max(part.y1, y); part.dots++
      // Two dots away is still the same line: crayon leaves holes.
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const [nx, ny] = [x + dx, y + dy]
        const next = ny * size + nx
        if (nx >= 0 && ny >= 0 && nx < size && ny < size && ink[next] && !of[next]) { of[next] = parts.length + 1; todo.push(next) }
      }
    }
    parts.push(part)
  }
  return { of, parts }
}

const middle = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1]

/** How wide the head is: from the mouth, and from a little above it, to the first long line on either side. That line is the edge of the head. */
function headAt({ of, parts }: Lines, size: number, mouth: Point, tall: number): { head: number; edge: number | null } {
  const long = (n: number) => { const p = parts[n - 1]; return !!p && Math.max(p.x1 - p.x0, p.y1 - p.y0) > tall * 0.22 }
  const mx = Math.round((mouth.x / 1000) * size)
  const widths: number[] = []
  let edge: number | null = null
  for (const up of [0, 0.03, 0.06, 0.09, 0.12]) {
    const y = Math.round((mouth.y / 1000 - up) * size)
    if (y < 0 || y >= size) continue
    const to = (way: 1 | -1) => { for (let x = mx; x >= 0 && x < size; x += way) if (long(of[y * size + x]!)) return x; return null }
    const [left, right] = [to(-1), to(1)]
    if (left !== null && right !== null && right > left) { widths.push(right - left); edge ??= of[y * size + left]! }
  }
  return { head: Math.max(120, Math.min(560, (widths.length ? Math.max(...widths) : tall * 0.32) * (1000 / size))), edge }
}

/** The features of the figure somebody touched. `ink` is a small see-through map of the picture. */
export function featuresIn(ink: Uint8Array, size: number, mouth: Point): (Features & { lines: Lines; ids: number[]; edge: number | null }) | null {
  const mine = figureInPicture(ink, size, mouth)
  const lines = linesIn(ink.map((v, i) => (v && mine[i] ? 1 : 0)), size)
  if (!lines.parts.length) return null
  const unit = 1000 / size
  const tall = Math.max(...lines.parts.map((p) => p.y1)) - Math.min(...lines.parts.map((p) => p.y0)) + 1
  // Crumbs of crayon are no lines.
  const ids = lines.parts.flatMap((p, i) => (p.dots > 3 ? [i] : []))
  // A line as thick as most of its rows are wide.
  const runs: number[] = []
  for (let y = 0; y < size; y += 2) for (let x = 0, run = 0; x <= size; x++) {
    if (x < size && lines.of[y * size + x]) run++
    else { if (run > 1) runs.push(run); run = 0 }
  }
  return {
    boxes: ids.map((i) => { const p = lines.parts[i]!; return { x: p.x0 * unit, y: p.y0 * unit, w: (p.x1 - p.x0 + 1) * unit, h: (p.y1 - p.y0 + 1) * unit } }),
    ...headAt(lines, size, mouth, tall),
    ink: 0,
    width: Math.max(9, Math.min(22, (middle(runs) ?? 4) * unit)),
    lines,
    ids,
  }
}

const NEAR = CRAYONS.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
/** The crayon the edge of the head was drawn with, or else most of the figure. Grey is the dark one, however lightly it was pressed. */
function crayonOf(data: Uint8ClampedArray, of: Int32Array, edge: number | null): number {
  const votes = NEAR.map(() => 0)
  for (let i = 0; i < of.length; i++) {
    if (!of[i] || (edge && of[i] !== edge)) continue
    const [r, g, b] = [data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!]
    if (Math.max(r, g, b) - Math.min(r, g, b) < 60) { votes[0]!++; continue }
    const far = NEAR.map((c) => c.reduce((sum, v, k) => sum + (v - data[i * 4 + k]!) ** 2, 0))
    votes[far.indexOf(Math.min(...far))]!++
  }
  return votes.indexOf(Math.max(...votes))
}

const canvasOf = (width: number, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return [c, c.getContext('2d', { willReadFrequently: true })!]
}

/** Her drawing from paper in its feeling. Her own picture is not changed: this is a copy in which the small line of the mouth rests. */
export async function actOnPhoto(drawing: Drawing, mouth: Point, face: Face): Promise<Acting> {
  const still = { drawing, mouth, marks: 0 }
  const image = new Image()
  image.src = drawing.image!
  await image.decode()
  const [, small] = canvasOf(SIZE)
  small.drawImage(image, 0, 0, SIZE, SIZE)
  const seen = small.getImageData(0, 0, SIZE, SIZE)
  const found = featuresIn(new Uint8Array(SIZE * SIZE).map((_, i) => (seen.data[i * 4 + 3]! > 60 ? 1 : 0)), SIZE, mouth)
  if (!found) return still
  const { marks, rests } = faceOn({ ...found, ink: crayonOf(seen.data, found.lines.of, found.edge) }, mouth, face)
  const resting = new Set(rests.map((n) => found.ids[n]! + 1))
  const [copy, g] = canvasOf(image.naturalWidth, image.naturalHeight)
  g.drawImage(image, 0, 0)
  g.globalCompositeOperation = 'destination-out'
  const [kx, ky] = [copy.width / SIZE, copy.height / SIZE]
  found.lines.of.forEach((n, i) => {
    // A dot more on every side takes the soft edge along.
    if (resting.has(n)) g.fillRect((i % SIZE - 1) * kx, (Math.floor(i / SIZE) - 1) * ky, 3 * kx, 3 * ky)
  })
  return { drawing: { image: copy.toDataURL('image/webp', 0.9), strokes: [...drawing.strokes, ...marks] }, mouth, marks: marks.length }
}
