import { act } from '../../shared/acting.ts'
import type { Drawing, Face, Point } from '../../shared/types.ts'
import { hasMango, readyFigure } from './useBody.ts'

/** What useBody does on a page, for whoever can wait for it: the drawing in its feeling, or as it is when that cannot be made. */
export async function inFeeling(drawing: Drawing, mouth: Point | undefined, face: Face): Promise<{ drawing: Drawing; mouth?: Point | undefined; marks?: number }> {
  const plain = { drawing, mouth }
  try {
    const figure = readyFigure(drawing)
    if (figure) {
      const { BODIES, FOUND_IT } = await import('../../shared/bodies.ts')
      return face === 'laugh' && hasMango(drawing) ? FOUND_IT : BODIES[figure][face]
    }
    if (!mouth) return plain
    return drawing.image ? await (await import('./photoFace.ts')).actOnPhoto(drawing, mouth, face) : act(drawing, mouth, face)
  } catch {
    return plain
  }
}
