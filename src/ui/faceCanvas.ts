import type { Face } from '../../shared/types.ts'
import { FEATURES, HEAD, SKIN } from './faceArt.ts'

/** One of the four faces, `size` wide, painted at a place of a picture. */
export function drawFace(g: CanvasRenderingContext2D, which: Face, x: number, y: number, size: number): void {
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = '#25222e'
  g.lineWidth = 5
  const head = new Path2D(HEAD)
  g.fillStyle = SKIN[which]
  g.fill(head)
  g.stroke(head)
  for (const { d, kind } of FEATURES[which]) {
    const line = new Path2D(d)
    g.lineWidth = kind === 'dot' ? 11 : kind === 'tear' ? 3 : kind === 'mouth-dots' ? 6 : 5
    if (kind === 'mouth' || kind === 'tear') {
      g.fillStyle = kind === 'mouth' ? '#d9301f' : '#2467d6'
      g.fill(line)
    }
    g.stroke(line)
  }
  g.restore()
}
