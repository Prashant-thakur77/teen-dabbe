import { boundsOf, figureAt } from './figures.ts'
import type { Drawing, Face, Point, Stroke } from './types.ts'

/** Her own drawing once its feeling is known. The last `marks` strokes are the face it makes, drawn with her crayon. */
export type Acting = { drawing: Drawing; mouth: Point; marks: number }

type Box = ReturnType<typeof boundsOf>
const longest = (b: Box) => Math.max(b.w, b.h)
const holds = (b: Box, p: Point) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h
const hangs = (b: Box) => b.h > 20 && b.h > b.w * 1.8
const middle = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

/** A round line comes back to where it began, or nearly. A smile does not. */
function round(s: Stroke, b: Box): boolean {
  const gap = Math.hypot(s.p[0]! - s.p.at(-2)!, s.p[1]! - s.p.at(-1)!)
  return s.p.length > 8 && gap < longest(b) * 0.4 && b.w < b.h * 2.2 && b.h < b.w * 2.2
}

/** The round line about the mouth, when there is one. A figure without a head gets a head of a usual size. */
function headOf(strokes: Stroke[], mouth: Point): number {
  const figure = boundsOf(strokes)
  const head = strokes
    .map((s) => ({ s, b: boundsOf([s]) }))
    .filter(({ s, b }) => holds(b, mouth) && b.h > figure.h * 0.15 && round(s, b))
    .sort((a, b) => a.b.w * a.b.h - b.b.w * b.b.h)[0]?.b
  return Math.max(120, Math.min(560, head ? (head.w + head.h) / 2 : figure.h * 0.32))
}

type Head = { head: Box; inside: Box[] }
/** A face has something high and something low in it. One line alone will do, unless it is one of two eyes with a dot in each. */
function hasFace({ head, inside }: Head, all: Head[]): boolean {
  const heights = inside.map((b) => middle(b).y)
  if (inside.length !== 1) return Math.max(...heights) - Math.min(...heights) > head.h * 0.2
  return !all.some((o) => o.head !== head && Math.abs(middle(o.head).y - middle(head).y) < head.h * 0.5 && Math.abs(o.head.h - head.h) < head.h * 0.5)
}

/** Where the mouth of a drawing is when nobody has touched it: the lowest small line in the middle of the head. A house or a bubble around a head is no head. */
export function likelyMouth(strokes: Stroke[]): Point {
  const boxes = strokes.map((s) => boundsOf([s]))
  const all = boundsOf(strokes)
  const rounds = boxes
    .filter((b, i) => b.h > all.h * 0.15 && round(strokes[i]!, b) && b.y < all.y + all.h * 0.5)
    .map((head) => ({ head, inside: boxes.filter((b) => longest(b) < longest(head) * 0.6 && holds(head, middle(b))) }))
  const heads = rounds
    .filter((r) => !rounds.some((o) => o.head !== r.head && holds(r.head, middle(o.head)) && o.head.w * o.head.h < r.head.w * r.head.h * 0.7 && hasFace(o, rounds)))
    .sort((a, b) => b.inside.length - a.inside.length || a.head.w * a.head.h - b.head.w * b.head.h)
  const best = heads[0]
  if (!best) return { x: all.x + all.w / 2, y: all.y + all.h * 0.25 }
  // Whiskers are at the side and a beard hangs down. A mouth does neither.
  const low = best.inside
    .filter((b) => middle(b).y > best.head.y + best.head.h * 0.55 && Math.abs(middle(b).x - middle(best.head).x) < best.head.w * 0.25)
    .sort((a, b) => Number(hangs(a)) - Number(hangs(b)) || middle(b).y - middle(a).y)[0]
  return low ? middle(low) : { x: best.head.x + best.head.w / 2, y: best.head.y + best.head.h * 0.7 }
}

const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length

/** A curve through three points, as short steps. */
function bow(a: Point, b: Point, c: Point): number[] {
  const p: number[] = []
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    const s = 1 - t
    p.push(Math.round(s * s * a.x + 2 * s * t * b.x + t * t * c.x), Math.round(s * s * a.y + 2 * s * t * b.y + t * t * c.y))
  }
  return p
}

function ring(m: Point, rx: number, ry: number): number[] {
  const p: number[] = []
  for (let i = 0; i <= 18; i++) p.push(Math.round(m.x + Math.cos((i / 18) * Math.PI * 2) * rx), Math.round(m.y + Math.sin((i / 18) * Math.PI * 2) * ry))
  return p
}

/** Lines to and fro, the way a child fills a shape. `half` says how far it reaches to the side at each height, from 0 at the top to 1. */
function filled(m: Point, top: number, bottom: number, step: number, half: (t: number) => number): number[] {
  const p: number[] = []
  const rows = Math.max(2, Math.ceil((bottom - top) / step))
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    const x = half(t) * (i % 2 ? 1 : -1)
    p.push(Math.round(m.x + x), Math.round(top + (bottom - top) * t))
  }
  return p
}

/** What the face is made from: the place of every line of the figure, the size of its head, and her crayon. */
export type Features = { boxes: Box[]; head: number; ink: number; width: number }

/**
 * Gives a child's own drawing the look of its feeling: brows, eyes and a mouth, made from the place she touched.
 * Her drawing itself stays as it is in the comic. Only the small line she drew for a mouth rests while this one shows,
 * and her eyes too when the figure laughs with its eyes shut.
 */
export function act(drawing: Drawing, mouth: Point, face: Face): Acting {
  const strokes = drawing.strokes.filter((s) => s.p.length > 1)
  if (drawing.image || !strokes.length) return { drawing, mouth, marks: 0 }
  const mine = figureAt(strokes, mouth, 1500)
  const boxes = strokes.map((s) => boundsOf([s]))
  const head = headOf(mine.map((i) => strokes[i]!), mouth)
  // Her crayon: the one she drew this figure with most.
  const most = new Map<string, number>()
  for (const i of mine) {
    const s = strokes[i]!
    most.set(`${s.c}/${s.w}`, (most.get(`${s.c}/${s.w}`) ?? 0) + s.p.length)
  }
  const [ink, width] = [...most].sort((a, b) => b[1] - a[1])[0]![0].split('/').map(Number) as [number, number]
  const { marks, rests } = faceOn({ boxes: mine.map((i) => boxes[i]!), head, ink, width }, mouth, face)
  const resting = new Set(rests.map((n) => mine[n]!))
  return { drawing: { ...drawing, strokes: [...strokes.filter((_, i) => !resting.has(i)), ...marks] }, mouth, marks: marks.length }
}

/** The lines of a feeling, and which of her small lines rest while they show. */
export function faceOn({ boxes, head, ink: c, width: w }: Features, mouth: Point, face: Face): { marks: Stroke[]; rests: number[] } {
  const small = boxes.map((_, i) => i).filter((i) => longest(boxes[i]!) < head * 0.62 + w && boxes[i]!.h < head * 0.34 + w)
  const near = (i: number, reach: number) => Math.abs(middle(boxes[i]!).y - mouth.y) < head * reach && Math.abs(middle(boxes[i]!).x - mouth.x) < head * 0.3
  const lips = small.filter((i) => near(i, 0.13) && !hangs(boxes[i]!))
  const eyes = small.filter((i) => {
    const c = middle(boxes[i]!)
    const up = mouth.y - c.y
    return !lips.includes(i) && up > head * 0.14 && up < head * 0.7 && Math.abs(c.x - mouth.x) < head * 0.45 && longest(boxes[i]!) < head * 0.32 + w
  })
  const left = eyes.filter((i) => middle(boxes[i]!).x < mouth.x)
  const right = eyes.filter((i) => middle(boxes[i]!).x >= mouth.x)
  const both = left.length > 0 && right.length > 0
  const eyeY = both ? mean(eyes.map((i) => middle(boxes[i]!).y)) : mouth.y - head * 0.34
  const lx = both ? mean(left.map((i) => middle(boxes[i]!).x)) : mouth.x - head * 0.19
  const rx = both ? mean(right.map((i) => middle(boxes[i]!).x)) : mouth.x + head * 0.19
  const browY = both ? Math.min(...eyes.map((i) => boxes[i]!.y)) - head * 0.07 : mouth.y - head * 0.42

  const line = Math.max(9, Math.min(w, head * 0.085))
  const thin = Math.max(6, line * 0.55)
  const red = c === 1 ? 0 : 1
  const brow = (x: number, way: 1 | -1, degrees: number): Stroke => {
    const half = head * 0.14
    const fall = Math.tan((degrees * Math.PI) / 180) * half
    // `way` is 1 for the left brow. A positive slope drops towards the nose.
    return { c, w: line * 1.25, p: [x - half, browY - fall * way, x, browY - 3, x + half, browY + fall * way].map(Math.round) }
  }
  const marks: Stroke[] = []
  if (face === 'angry') {
    const [a, b] = [head * 0.22, head * 0.1]
    const box = [mouth.x - a * 0.86, mouth.y - b, mouth.x + a * 0.86, mouth.y - b, mouth.x + a, mouth.y + b, mouth.x - a, mouth.y + b, mouth.x - a * 0.86, mouth.y - b].map(Math.round)
    marks.push(brow(lx, 1, 24), brow(rx, -1, 24), { c, w: line * 0.8, p: box }, { c, w: thin * 0.7, p: [mouth.x - a * 0.93, mouth.y, mouth.x + a * 0.93, mouth.y].map(Math.round) })
    for (const x of [-0.5, 0, 0.5]) marks.push({ c, w: thin * 0.7, p: [mouth.x + a * x * 0.9, mouth.y - b, mouth.x + a * x, mouth.y + b].map(Math.round) })
    for (const side of [-1, 1]) {
      const x = mouth.x + side * head * 0.68
      const y = mouth.y - head * 0.5
      marks.push({ c: 1, w: line, p: [x, y, x + side * head * 0.15, y - head * 0.02, x + side * head * 0.07, y - head * 0.14, x + side * head * 0.24, y - head * 0.19].map(Math.round) })
    }
  } else if (face === 'sad') {
    const [a, b] = [head * 0.17, head * 0.1]
    marks.push(brow(lx, -1, 18), brow(rx, 1, 18), { c, w: line, p: bow({ x: mouth.x - a, y: mouth.y + b * 0.6 }, { x: mouth.x, y: mouth.y - b * 1.3 }, { x: mouth.x + a, y: mouth.y + b * 0.6 }) })
    for (const [x, down] of [[lx, 0], [rx, 0.1]] as const) {
      const y = eyeY + head * (0.09 + down)
      marks.push({ c: 4, w: line, p: [x, y, x - head * 0.03, y + head * 0.07, x, y + head * 0.1, x + head * 0.03, y + head * 0.07, x, y].map(Math.round) })
    }
  } else if (face === 'laugh') {
    const [a, b] = [head * 0.2, head * 0.26]
    const top = mouth.y - b * 0.4
    for (const x of [lx, rx]) marks.push({ c, w: line, p: bow({ x: x - head * 0.09, y: eyeY + head * 0.04 }, { x, y: eyeY - head * 0.11 }, { x: x + head * 0.09, y: eyeY + head * 0.04 }) })
    marks.push({ c: red, w: thin * 1.5, p: filled(mouth, top + thin, top + b - thin, thin * 1.3, (t) => Math.max(2, a * Math.sqrt(1 - t * t) - thin)) })
    marks.push({ c, w: line * 0.8, p: [...bow({ x: mouth.x - a, y: top }, { x: mouth.x - a * 0.9, y: top + b }, { x: mouth.x, y: top + b }), ...bow({ x: mouth.x, y: top + b }, { x: mouth.x + a * 0.9, y: top + b }, { x: mouth.x + a, y: top }), Math.round(mouth.x - a), Math.round(top)] })
  } else {
    const r = head * 0.05
    marks.push(brow(lx, -1, 8), brow(rx, 1, 8), { c, w: line * 0.9, p: ring(mouth, r, r * 1.15) })
    // One hand beside the mouth, so that only one person hears it.
    const x = mouth.x + head * 0.2
    marks.push({ c, w: line, p: bow({ x, y: mouth.y - head * 0.17 }, { x: x + head * 0.15, y: mouth.y }, { x, y: mouth.y + head * 0.17 }) })
  }
  return { marks, rests: face === 'laugh' && both ? [...lips, ...eyes] : lips }
}
