import { figureAt, type Actor } from '../../shared/figures.ts'
import type { Face } from '../../shared/types.ts'
import { prepare } from '../stage/crayon.ts'
import { inFeeling } from '../stage/inFeeling.ts'
import { asPng } from '../ui/giveFile.ts'

/** The size a chat app asks of a sticker. */
const SIDE = 512
const WORK = 640
const EDGE = 15
const AIR = 8

/** Where there is anything on a sheet. */
function inked(c: HTMLCanvasElement): { x: number; y: number; w: number; h: number } | null {
  const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
  let [x0, y0, x1, y1] = [c.width, c.height, -1, -1]
  for (let i = 3, n = 0; i < data.length; i += 4, n++) {
    if (data[i]! < 24) continue
    const x = n % c.width
    const y = (n - x) / c.width
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

const canvas = (side: number) => {
  const c = document.createElement('canvas')
  c.width = c.height = side
  return [c, c.getContext('2d')!] as const
}

/** Somebody from the story in one feeling, cut out with a white edge. Everything around it is see-through. */
export async function sticker({ drawing: plain, mouth: said }: Actor, face: Face, name: string): Promise<File> {
  const { drawing, mouth, marks = 0 } = await inFeeling(plain, said, face)
  const every = drawing.strokes.map((_, i) => i)
  const hers = drawing.strokes.length - marks
  const members = mouth && hers ? [...new Set([...figureAt(drawing.strokes.slice(0, hers), mouth, 1500), ...every.slice(hers)])] : every
  const scene = await prepare(drawing, members, mouth, WORK, true, face === 'sad')
  const [flat, f] = canvas(WORK)
  for (const sheet of [scene.body, scene.figure[0]]) if (sheet) f.drawImage(sheet, 0, 0)
  const at = inked(flat)
  if (!at) throw new Error('nothing drawn')

  // The same cut-out all in white. Laid down in a ring, it makes the edge.
  const [white, w] = canvas(WORK)
  w.drawImage(flat, 0, 0)
  w.globalCompositeOperation = 'source-in'
  w.fillStyle = '#ffffff'
  w.fillRect(0, 0, WORK, WORK)

  const room = SIDE - 2 * (EDGE + AIR)
  const k = room / Math.max(at.w, at.h)
  const [x, y] = [(SIDE - at.w * k) / 2, (SIDE - at.h * k) / 2]
  const [out, g] = canvas(SIDE)
  g.imageSmoothingQuality = 'high'
  const put = (sheet: HTMLCanvasElement, dx = 0, dy = 0) => g.drawImage(sheet, at.x, at.y, at.w, at.h, x + dx, y + dy, at.w * k, at.h * k)
  for (const r of [EDGE, EDGE / 2]) for (let i = 0; i < 32; i++) put(white, r * Math.cos((i / 32) * Math.PI * 2), r * Math.sin((i / 32) * Math.PI * 2))
  put(flat)
  return asPng(out, name)
}

/** Brings in what the feelings need, before anybody asks for a sticker. */
export const warm = async (cast: Actor[]): Promise<void> => {
  for (const { drawing, mouth } of cast) await inFeeling(drawing, mouth, 'sad')
}
