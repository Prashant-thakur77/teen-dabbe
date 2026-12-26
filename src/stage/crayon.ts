import { boundsOf } from '../../shared/figures.ts'
import type { Pose } from '../../shared/motion.ts'
import type { Drawing, Face, Point, Stroke } from '../../shared/types.ts'
import { CRAYONS } from './colours.ts'
import { bodyOf } from './body.ts'
import { figureInPicture } from './split.ts'

const FRAMES = 3
/** Room around the paper, so a loud figure can burst out of its box. */
export const MARGIN = 0.18

/** A steady random number for each seed, so a line shimmers but never drifts. */
function dice(seed: number): () => number {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let grain: HTMLCanvasElement | undefined
function grainTile(): HTMLCanvasElement {
  if (grain) return grain
  grain = document.createElement('canvas')
  grain.width = grain.height = 128
  const g = grain.getContext('2d')!
  const image = g.createImageData(128, 128)
  const roll = dice(7)
  for (let i = 0; i < 128 * 128; i++) {
    const v = roll()
    image.data[i * 4 + 3] = v > 0.86 ? 190 : v > 0.62 ? 70 : 0
  }
  g.putImageData(image, 0, 0)
  return grain
}

export function drawStroke(g: CanvasRenderingContext2D, s: Stroke, wobble: () => number, amount: number): void {
  if (s.p.length < 2) return
  const off = () => (wobble() - 0.5) * amount
  g.strokeStyle = g.fillStyle = CRAYONS[s.c] ?? CRAYONS[0]
  g.lineWidth = s.w
  g.lineCap = g.lineJoin = 'round'
  if (s.p.length === 2) {
    g.beginPath()
    g.arc(s.p[0]!, s.p[1]!, s.w / 2, 0, Math.PI * 2)
    g.fill()
    return
  }
  g.beginPath()
  let px = s.p[0]! + off()
  let py = s.p[1]! + off()
  g.moveTo(px, py)
  for (let i = 2; i + 1 < s.p.length; i += 2) {
    const x = s.p[i]! + off()
    const y = s.p[i + 1]! + off()
    g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2)
    px = x
    py = y
  }
  g.lineTo(px, py)
  g.stroke()
}

function sheet(width: number, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const g = c.getContext('2d')!
  return [c, g]
}

function layer(strokes: Stroke[], size: number, frame: number, photo?: HTMLCanvasElement): HTMLCanvasElement {
  const [c, g] = sheet(size)
  g.scale(size / 1000, size / 1000)
  strokes.forEach((s, i) => drawStroke(g, s, dice(i * 31 + frame * 977 + 1), 5))
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = g.createPattern(grainTile(), 'repeat')!
  g.setTransform(1, 0, 0, 1, frame * 7, frame * 5)
  g.fillRect(-10, -10, size + 20, size + 20)
  if (photo) {
    // Real crayon has its own grain. It only shivers a little, like the drawn lines do.
    const roll = dice(frame * 131 + 5)
    const k = size / 1000
    g.globalCompositeOperation = 'destination-over'
    g.setTransform(1, 0, 0, 1, size / 2 + (roll() - 0.5) * 4 * k, size / 2 + (roll() - 0.5) * 4 * k)
    g.rotate((roll() - 0.5) * 0.006)
    g.drawImage(photo, -size / 2, -size / 2)
  }
  return c
}

const SMALL = 200
/** The blue crayon. */
const TEARS = 4

/** Cuts a photographed drawing into the figure that speaks and everything else. */
function divide(image: HTMLImageElement, mouth: Point | undefined, size: number) {
  const [, look] = sheet(SMALL)
  look.drawImage(image, 0, 0, SMALL, SMALL)
  const seen = look.getImageData(0, 0, SMALL, SMALL)
  const ink = new Uint8Array(SMALL * SMALL).map((_, i) => (seen.data[i * 4 + 3]! > 60 ? 1 : 0))
  const mine = mouth ? figureInPicture(ink, SMALL, mouth) : ink
  const at = { x0: SMALL, y0: SMALL, x1: 0, y1: 0 }
  mine.forEach((v, i) => {
    seen.data[i * 4 + 3] = v ? 255 : 0
    if (!v || !ink[i]) return
    const x = i % SMALL
    const y = Math.floor(i / SMALL)
    at.x0 = Math.min(at.x0, x); at.x1 = Math.max(at.x1, x + 1); at.y0 = Math.min(at.y0, y); at.y1 = Math.max(at.y1, y + 1)
  })
  look.putImageData(seen, 0, 0)
  const part = (keep: 'destination-in' | 'destination-out') => {
    const [c, g] = sheet(size)
    g.drawImage(image, 0, 0, size, size)
    if (!mouth) return c
    g.globalCompositeOperation = keep
    g.drawImage(look.canvas, 0, 0, size, size)
    return c
  }
  const k = 1000 / SMALL
  const bounds = at.x1 > at.x0 ? { x: at.x0 * k, y: at.y0 * k, w: (at.x1 - at.x0) * k, h: (at.y1 - at.y0) * k } : null
  return { figure: part('destination-in'), rest: mouth ? part('destination-out') : null, bounds }
}

const around = (a: Bounds, b: Bounds): Bounds => {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}
type Bounds = ReturnType<typeof boundsOf>

export type Scene = { body?: HTMLCanvasElement; figure: HTMLCanvasElement[]; rest: HTMLCanvasElement[]; foot: Point; mouth: Point }

/** Paints the figure and everything else on separate sheets, three slightly different times each. */
export async function prepare(drawing: Drawing, members: number[], mouth: Point | undefined, size: number, printed = false, wet = false): Promise<Scene> {
  let photo: ReturnType<typeof divide> | undefined
  if (drawing.image) {
    const image = new Image()
    image.src = drawing.image
    await image.decode()
    photo = divide(image, mouth, size)
  }
  const inFigure = new Set(members)
  const figureStrokes = drawing.strokes.filter((_, i) => inFigure.has(i))
  const restStrokes = drawing.strokes.filter((_, i) => !inFigure.has(i))
  const drawn = boundsOf(figureStrokes)
  const b = !photo?.bounds ? drawn : figureStrokes.length ? around(drawn, photo.bounds) : photo.bounds
  const turns = Array.from({ length: FRAMES }, (_, i) => i)
  const figure = turns.map((f) => layer(figureStrokes, size, f, photo?.figure))
  return {
    ...(printed ? { body: paperUnder(figure[0]!, size, wet ? figureStrokes.filter((s) => s.c === TEARS) : []) } : {}),
    figure,
    rest: restStrokes.length || photo?.rest ? turns.map((f) => layer(restStrokes, size, f, photo?.rest ?? undefined)) : [],
    foot: { x: b.x + b.w / 2, y: Math.min(980, b.y + b.h) },
    mouth: mouth ?? { x: b.x + b.w * 0.7, y: b.y + b.h * 0.3 },
  }
}

/** What the lines of a figure close in, cut from white paper and laid a little off the lines, as on a cheap label. */
export function paperUnder(figure: HTMLCanvasElement, size: number, edged: Stroke[] = []): HTMLCanvasElement {
  const [small, look] = sheet(SMALL)
  look.drawImage(figure, 0, 0, SMALL, SMALL)
  const seen = look.getImageData(0, 0, SMALL, SMALL)
  bodyOf(new Uint8Array(SMALL * SMALL).map((_, i) => (seen.data[i * 4 + 3]! > 40 ? 1 : 0)), SMALL).forEach((v, i) => {
    seen.data.set([255, 253, 246, v ? 255 : 0], i * 4)
  })
  look.putImageData(seen, 0, 0)
  const [c, g] = sheet(size)
  g.imageSmoothingQuality = 'high'
  const off = size * 0.006
  g.drawImage(small, off, off, size, size)
  // Blue tears on blue ink need an edge of paper.
  g.scale(size / 1000, size / 1000)
  g.strokeStyle = '#fffdf6'
  g.lineCap = g.lineJoin = 'round'
  for (const { w, p } of edged) {
    g.lineWidth = w + 14
    g.beginPath()
    for (let n = 0; n + 1 < p.length; n += 2) g.lineTo(p[n]!, p[n + 1]!)
    g.stroke()
  }
  return c
}

/** The paper under a figure that is still being drawn. Each step lays down half of what is closed by now, so a body comes in softly after its line. */
export function paperGrows(figure: HTMLCanvasElement, size: number) {
  const [body, g] = sheet(size)
  const more = () => {
    g.globalAlpha = 0.5
    g.drawImage(paperUnder(figure, size), 0, 0)
  }
  return { body, more }
}

/** A sheet while it is being drawn on. Each stroke is painted once, on top of the ones before it, so a slow phone keeps up. */
export function growing(strokes: Stroke[], width: number, height: number, k: number, turn = 0, fills: string[] = []) {
  const [whole, g] = sheet(width, height)
  const [one, h] = sheet(width, height)
  const pattern = h.createPattern(grainTile(), 'repeat')!
  const add = (i: number) => {
    const s = strokes[i]!
    if (s.c >= CRAYONS.length) {
      g.setTransform(k, 0, 0, k, 0, 0)
      g.fillStyle = fills[s.c - CRAYONS.length] ?? 'transparent'
      g.beginPath()
      for (let n = 0; n + 1 < s.p.length; n += 2) g.lineTo(s.p[n]!, s.p[n + 1]!)
      g.fill()
      g.setTransform(1, 0, 0, 1, 0, 0)
      return
    }
    const b = boundsOf([s])
    const room = s.w / 2 + 8
    const x = Math.max(0, Math.floor((b.x - room) * k))
    const y = Math.max(0, Math.floor((b.y - room) * k))
    const w = Math.min(width - x, Math.ceil((b.w + room * 2) * k) + 1)
    const tall = Math.min(height - y, Math.ceil((b.h + room * 2) * k) + 1)
    if (w <= 0 || tall <= 0) return
    h.setTransform(1, 0, 0, 1, 0, 0)
    h.globalCompositeOperation = 'source-over'
    h.clearRect(x, y, w, tall)
    h.setTransform(k, 0, 0, k, 0, 0)
    drawStroke(h, s, dice(i * 31 + turn * 977 + 1), 5)
    h.setTransform(1, 0, 0, 1, 0, 0)
    h.globalCompositeOperation = 'destination-out'
    h.fillStyle = pattern
    h.fillRect(x, y, w, tall)
    g.drawImage(one, x, y, w, tall, x, y, w, tall)
  }
  return { whole, add }
}

/** One frame of the performance. */
export function paint(g: CanvasRenderingContext2D, scene: Scene, p: Pose, size: number, seconds: number, level: number, face: Face | null, calm: boolean): void {
  const frame = calm ? 0 : Math.floor(seconds * 8) % FRAMES
  const k = size / 1000
  const edge = Math.round(size * MARGIN)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  g.translate(edge, edge)
  if (scene.rest.length) g.drawImage(scene.rest[frame]!, 0, 0)
  const { x, y } = scene.foot
  g.translate((x + p.dx) * k, (y + p.dy) * k)
  g.rotate(p.turn)
  g.scale(p.sx, p.sy)
  g.translate(-x * k, -y * k)
  if (scene.body) g.drawImage(scene.body, 0, 0)
  const sheetNow = scene.figure[frame % scene.figure.length]!
  if (p.bold > 0.5) {
    const d = (p.bold * k) / 2
    for (const [ox, oy] of [[d, 0], [-d, 0], [0, d], [0, -d]] as const) g.drawImage(sheetNow, ox, oy)
  }
  g.drawImage(sheetNow, 0, 0)
  if (level > 0.06) marks(g, scene.mouth, level, seconds, face, k, calm)
}

/** Two tears, one down each cheek. A drawing has eyes somewhere above its mouth, wherever a child put them. */
function tears(g: CanvasRenderingContext2D, mouth: Point, seconds: number, k: number): void {
  g.scale(k, k)
  g.fillStyle = CRAYONS[4]!
  for (const [x, late] of [[-74, 0], [70, 0.45]] as const) {
    const fall = ((seconds + late) / 0.9) % 1
    g.save()
    g.globalAlpha = Math.min(1, (1 - fall) * 3)
    g.translate(mouth.x + x, mouth.y - 72 + fall * 120)
    g.beginPath()
    g.moveTo(0, -24); g.quadraticCurveTo(22, 12, 0, 18); g.quadraticCurveTo(-22, 12, 0, -24)
    g.fill()
    g.restore()
  }
}

/** Crayon marks at the mouth. Plain arcs until the guess, then marks that fit the feeling. */
function marks(g: CanvasRenderingContext2D, mouth: Point, level: number, seconds: number, face: Face | null, k: number, calm: boolean): void {
  if (face === 'sad') return tears(g, mouth, calm ? 0.2 : seconds, k)
  const roll = dice(Math.floor(calm ? 0 : seconds * 8))
  // Into the open air: away from the edge of the sheet, and in front of an animal that looks to the left.
  const side = mouth.x > 640 || mouth.x < 380 ? -1 : 1
  g.scale(k, k)
  g.translate(mouth.x + side * 70, mouth.y - 20)
  g.scale(side, 1)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = face === 'angry' ? CRAYONS[1] : face === 'laugh' ? CRAYONS[2] : face === 'whisper' ? CRAYONS[5] : CRAYONS[0]
  g.lineWidth = face === 'whisper' ? 6 : face === 'angry' ? 13 : 9
  const reach = 40 + level * 110
  for (const a of [-0.55, 0, 0.55]) {
    g.save()
    g.rotate(a + (roll() - 0.5) * 0.08)
    g.beginPath()
    if (face === 'angry') {
      g.moveTo(34, 0); g.lineTo(34 + reach * 0.35, -20); g.lineTo(34 + reach * 0.6, 18); g.lineTo(34 + reach, -6)
    } else if (face === 'laugh') {
      g.arc(34 + reach * 0.5, 0, 17 + level * 10, 0.1, Math.PI - 0.1)
    } else if (face === 'whisper') {
      g.setLineDash([3, 17]); g.moveTo(28, 0); g.lineTo(34 + reach * 0.7, 0)
    } else {
      g.arc(0, 0, 40 + reach * 0.5, -0.2, 0.2)
    }
    g.stroke()
    g.restore()
  }
}
