import { boundsOf } from '../../shared/figures.ts'
import type { Pose } from '../../shared/motion.ts'
import type { Drawing, Face, Point, Stroke } from '../../shared/types.ts'

export const CRAYONS = ['#25222e', '#e23a2e', '#f58a07', '#1f9d57', '#2467d6', '#c93f92'] as const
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

function sheet(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  return [c, g]
}

function layer(strokes: Stroke[], size: number, frame: number, image?: HTMLImageElement): HTMLCanvasElement {
  const [c, g] = sheet(size)
  g.scale(size / 1000, size / 1000)
  if (image) g.drawImage(image, 0, 0, 1000, 1000)
  strokes.forEach((s, i) => drawStroke(g, s, dice(i * 31 + frame * 977 + 1), 5))
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = g.createPattern(grainTile(), 'repeat')!
  g.setTransform(1, 0, 0, 1, frame * 7, frame * 5)
  g.fillRect(-10, -10, size + 20, size + 20)
  return c
}

export type Scene = { figure: HTMLCanvasElement[]; rest: HTMLCanvasElement[]; foot: Point; mouth: Point }

/** Paints the figure and everything else on separate sheets, three slightly different times each. */
export async function prepare(drawing: Drawing, members: number[], mouth: Point | undefined, size: number): Promise<Scene> {
  let image: HTMLImageElement | undefined
  if (drawing.image) {
    image = new Image()
    image.src = drawing.image
    await image.decode()
  }
  const inFigure = new Set(members)
  const figureStrokes = drawing.strokes.filter((_, i) => inFigure.has(i))
  const restStrokes = drawing.strokes.filter((_, i) => !inFigure.has(i))
  const b = boundsOf(figureStrokes)
  const turns = Array.from({ length: FRAMES }, (_, i) => i)
  return {
    figure: turns.map((f) => layer(figureStrokes, size, f, image)),
    rest: restStrokes.length ? turns.map((f) => layer(restStrokes, size, f)) : [],
    foot: { x: b.x + b.w / 2, y: Math.min(980, b.y + b.h) },
    mouth: mouth ?? { x: b.x + b.w * 0.7, y: b.y + b.h * 0.3 },
  }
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
  const sheetNow = scene.figure[frame]!
  if (p.bold > 0.5) {
    const d = (p.bold * k) / 2
    for (const [ox, oy] of [[d, 0], [-d, 0], [0, d], [0, -d]] as const) g.drawImage(sheetNow, ox, oy)
  }
  g.drawImage(sheetNow, 0, 0)
  if (level > 0.06) marks(g, scene.mouth, level, seconds, face, k, calm)
}

/** Crayon marks at the mouth. Plain arcs until the guess, then marks that fit the feeling. */
function marks(g: CanvasRenderingContext2D, mouth: Point, level: number, seconds: number, face: Face | null, k: number, calm: boolean): void {
  const roll = dice(Math.floor(calm ? 0 : seconds * 8))
  const side = mouth.x > 640 ? -1 : 1
  g.scale(k, k)
  g.translate(mouth.x + side * 70, mouth.y - 20)
  g.scale(side, 1)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = face === 'angry' ? CRAYONS[1] : face === 'sad' ? CRAYONS[4] : face === 'laugh' ? CRAYONS[2] : face === 'whisper' ? CRAYONS[5] : CRAYONS[0]
  g.lineWidth = face === 'whisper' ? 6 : face === 'angry' ? 13 : 9
  const reach = 40 + level * 110
  for (const a of [-0.55, 0, 0.55]) {
    g.save()
    g.rotate(a + (roll() - 0.5) * 0.08)
    g.beginPath()
    if (face === 'angry') {
      g.moveTo(34, 0); g.lineTo(34 + reach * 0.35, -20); g.lineTo(34 + reach * 0.6, 18); g.lineTo(34 + reach, -6)
    } else if (face === 'sad') {
      g.translate(20 + reach * 0.4, 30 + ((seconds * 90) % 70))
      g.moveTo(0, -16); g.quadraticCurveTo(15, 10, 0, 14); g.quadraticCurveTo(-15, 10, 0, -16)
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
