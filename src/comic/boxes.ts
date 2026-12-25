import { actorsIn } from '../../shared/figures.ts'
import type { HiddenBox } from '../../shared/types.ts'
import type { Scene } from '../film/film.ts'
import type { About, StoryLine } from '../make/draft.ts'
import { loadClip } from '../sound.ts'

/** What the film shows: only boxes whose answer this reader has already seen. */
export const scenesOf = (boxes: HiddenBox[]) => (): Promise<Scene[]> =>
  Promise.all(boxes.map(async (b) => ({
    drawing: b.drawing, mouth: b.mouth, face: b.truth?.meant ?? null, heard: b.guess?.face,
    line: b.truth?.line ?? b.caption?.line, beats: b.truth?.beats, clip: b.clip && (await loadClip(b.clip)),
  })))

/** The lines this reader has already heard, in the language they were heard in. */
export const linesOf = (boxes: HiddenBox[]): StoryLine[] =>
  boxes.flatMap((b) => {
    const line = b.truth?.line ?? b.caption?.line
    return line ? [{ line, face: b.truth?.meant ?? null }] : []
  })

/** What the next comic has to know, so that the story can go on from the last box of this one. */
export const carryOn = (id: string, boxes: HiddenBox[]): Pick<About, 'before'> => {
  const last = boxes.at(-1)
  return last ? { before: { id, lines: linesOf(boxes), last: last.drawing, cast: actorsIn(boxes) } } : {}
}

export const isGuessed = (b: HiddenBox | undefined): boolean => !!b && (!!b.guess || b.plays !== 'performed')
