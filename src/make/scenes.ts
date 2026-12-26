import type { Scene } from '../film/film.ts'
import { loadClip } from '../sound.ts'
import { drawingOf, type Box } from './draft.ts'

/** What the film shows and plays for each box. */
export const scenesOf = (boxes: Box[]): Promise<Scene[]> =>
  Promise.all(boxes.map(async (b) => {
    const performed = b.plays === 'performed' && b.take
    const clip = performed ? performed.clip : b.plays === 'own' ? b.own : null
    return {
      drawing: drawingOf(b), mouth: b.mouth, face: performed ? performed.face : null,
      line: performed ? performed.line : clip ? b.line : undefined, beats: performed ? performed.beats : undefined, clip: clip && (await loadClip(clip)),
    }
  }))
