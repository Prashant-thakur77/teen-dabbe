import { PHOTO } from '../../shared/sheet.ts'
import { LIMITS } from '../../shared/types.ts'
import type { Picture } from './scan.ts'
import type { Scanned } from './scan.worker.ts'

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const
}

/** Opens a photo, turned the way the phone held it. Throws when it is not a picture this browser knows. */
export async function openPhoto(file: Blob): Promise<Picture> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, PHOTO / Math.max(image.width, image.height))
  const [c, g] = canvasOf(Math.round(image.width * k), Math.round(image.height * k))
  g.imageSmoothingQuality = 'high'
  g.drawImage(image, 0, 0, c.width, c.height)
  image.close()
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data as Picture['data'] }
}

export function readSheet(photo: Picture): Promise<Scanned> {
  const worker = new Worker(new URL('./scan.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<Scanned>((done, fail) => {
    worker.onmessage = (e: MessageEvent<Scanned>) => done(e.data)
    worker.onerror = () => fail(new Error('The photo could not be read.'))
    worker.postMessage(photo, [photo.data.buffer])
  }).finally(() => worker.terminate())
}

const drawn = ({ w, h, data }: Picture) => {
  const [c, g] = canvasOf(w, h)
  g.putImageData(new ImageData(data, w, h), 0, 0)
  return c
}

/** A drawing small enough to travel with a comic. */
export function asCutOut(p: Picture): string {
  const whole = drawn(p)
  for (const [scale, quality] of [[1, 0.85], [1, 0.6], [0.7, 0.7], [0.5, 0.6], [0.3, 0.5]] as const) {
    const [c, g] = canvasOf(Math.round(p.w * scale), Math.round(p.h * scale))
    g.drawImage(whole, 0, 0, c.width, c.height)
    // Browsers that cannot make WebP answer with PNG, which is larger.
    const url = c.toDataURL('image/webp', quality)
    if (url.length * 0.75 < LIMITS.imageBytes) return url
  }
  throw new Error('The drawing is too large.')
}

/** A written line with some white around it, ready to be read. */
export async function asPng(p: Picture): Promise<Blob> {
  const edge = 40
  const [c, g] = canvasOf(p.w + 2 * edge, p.h + 2 * edge)
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(drawn(p), edge, edge)
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/png'))
  if (!blob) throw new Error('The line could not be saved.')
  return blob
}
