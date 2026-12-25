import type { Beat, Drawing, Face, Point } from '../../shared/types.ts'
import { wordAt } from '../ui/SpokenLine.tsx'

/** One box of the comic, with everything the film shows and nothing it has to ask for. */
export type FilmBox = {
  drawing: Drawing
  mouth?: Point | undefined
  /** Null for a box nobody talks in, or one that plays a real recording. */
  face: Face | null
  /** What the other one heard. */
  heard?: Face | undefined
  seconds: number
  line?: string | undefined
  beats?: Beat[] | undefined
}

export const PER_SECOND = 24
const TITLE = 1.5
const DRAWN = 0.9
/** Long enough to guess the feeling before its face appears, and to see it. */
const REST = 1.3
export const FACE_AFTER = 0.35
const SILENT = 1.6
const END = 3.2

/** When each box begins, when its voice begins, and when it is over. */
export type Cue = { from: number; voice: number; to: number }
export type Plan = { title: number; cues: Cue[]; end: number; seconds: number }

export function plan(boxes: Pick<FilmBox, 'seconds'>[]): Plan {
  let at = TITLE
  const cues = boxes.map(({ seconds }): Cue => {
    const from = at
    const voice = from + DRAWN
    at = voice + (seconds || SILENT) + REST
    return { from, voice, to: at }
  })
  return { title: TITLE, cues, end: at, seconds: at + END }
}

/** How much of a drawing is on the paper, from 0 to 1. */
export const drawnAt = (cue: Cue, t: number): number => Math.max(0, Math.min(1, (t - cue.from) / (cue.voice - cue.from)))

export const litAt = (box: FilmBox, cue: Cue, t: number): number => (box.beats && t >= cue.voice && t < cue.voice + box.seconds ? wordAt(box.beats, t - cue.voice) : -1)

export type Placed = { word: string; n: number; x: number; wide: number; row: number }

/** Breaks a line into centred rows that fit. */
export function rows(words: string[], room: number, gap: number, widthOf: (w: string) => number): { placed: Placed[]; count: number } {
  const lines: { n: number; word: string; wide: number }[][] = [[]]
  let used = 0
  words.forEach((word, n) => {
    const wide = widthOf(word)
    const row = lines.at(-1)!
    if (row.length && used + gap + wide > room) {
      lines.push([{ n, word, wide }])
      used = wide
    } else {
      used += (row.length ? gap : 0) + wide
      row.push({ n, word, wide })
    }
  })
  const placed = lines.flatMap((row, r) => {
    let x = -(row.reduce((sum, w) => sum + w.wide, 0) + gap * (row.length - 1)) / 2
    return row.map(({ n, word, wide }) => {
      const at = { word, n, x, wide, row: r }
      x += wide + gap
      return at
    })
  })
  return { placed, count: lines.length }
}
