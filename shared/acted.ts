import acted from '../docs/evidence/acted.json' with { type: 'json' }
import type { Tally } from './count.ts'
import { FACES, LANGS, type Face, type Lang } from './types.ts'

/** One clip in numbers. `pitch` and `spread` are null when hardly any of it is voice, as in a whisper. */
export type ActedRow = { lang: Lang; n: number; face: Face | null; seconds: number; loudness: number; pitch: number | null; spread: number | null; voiced: number }
export const ACTED = acted as { ran: string | null; rows: ActedRow[] }

/** How a performed clip differs from the plain reading of the same line: semitones, semitones, decibels, per cent longer, share that is voice. */
type Change = [pitch: number, spread: number, loudness: number, longer: number, voiced: number]
const change = (r: ActedRow, plain: ActedRow): Change => [
  r.pitch && plain.pitch ? 12 * Math.log2(r.pitch / plain.pitch) : 0,
  r.spread !== null && plain.spread !== null ? r.spread - plain.spread : 0,
  r.loudness - plain.loudness,
  (r.seconds / plain.seconds - 1) * 100,
  (r.voiced - plain.voiced) * 100,
]

export type Clip = { lang: Lang; face: Face; by: number[] }
/** The value that a share of the list lies under. */
const at = (list: number[], share: number) => {
  const l = [...list].sort((a, b) => a - b)
  const k = (l.length - 1) * share
  return l[Math.floor(k)]! + (l[Math.ceil(k)]! - l[Math.floor(k)]!) * (k % 1)
}
const mean = (list: number[]) => list.reduce((s, x) => s + x, 0) / Math.max(1, list.length)

/** The feeling whose average change is nearest. Each thing is counted in steps of its own usual spread. */
export function nearest(clip: Clip, known: Clip[], faces: readonly Face[]): Face {
  const step = clip.by.map((_, k) => {
    const all = known.map((c) => c.by[k]!)
    const m = mean(all)
    return Math.sqrt(mean(all.map((x) => (x - m) ** 2))) || 1
  })
  const far = (face: Face) => {
    const same = known.filter((c) => c.face === face)
    return clip.by.reduce((s, x, k) => s + ((x - mean(same.map((c) => c.by[k]!))) / step[k]!) ** 2, 0)
  }
  return faces.reduce((a, b) => (far(b) < far(a) ? b : a))
}

export type Acted = {
  all: Tally
  noLaugh: Tally
  /** `change` is the middle clip, `half` is where the middle half of them lies. */
  byFace: { face: Face; named: Tally; change: Change; half: { from: Change; to: Change } }[]
  byLang: { lang: Lang; named: Tally }[]
  /** `instead[meant][named]` */
  instead: Record<Face, Record<Face, number>>
}

/** Each performed clip against the plain reading of the same line. */
export function changesOf(rows: ActedRow[]): Clip[] {
  const plain = new Map(rows.filter((r) => r.face === null).map((r) => [`${r.lang}/${r.n}`, r]))
  return rows.flatMap((r): Clip[] => {
    const base = plain.get(`${r.lang}/${r.n}`)
    return r.face && base ? [{ lang: r.lang, face: r.face, by: change(r, base) }] : []
  })
}

/** A rule learns from ten languages and names the feelings in the eleventh, for each language once. */
export function readActed(rows = ACTED.rows): Acted | null {
  if (!rows.length) return null
  const clips = changesOf(rows)
  const guess = (faces: readonly Face[]) => {
    const mine = clips.filter((c) => faces.includes(c.face))
    return mine.map((c) => ({ ...c, named: nearest(c, mine.filter((k) => k.lang !== c.lang), faces) }))
  }
  const named = guess(FACES)
  const right = (list: { face: Face; named: Face }[]): Tally => ({ right: list.filter((c) => c.face === c.named).length, total: list.length })
  return {
    all: right(named),
    noLaugh: right(guess(FACES.filter((f) => f !== 'laugh'))),
    byFace: FACES.map((face) => {
      const mine = named.filter((c) => c.face === face)
      const all = (share: number) => [0, 1, 2, 3, 4].map((k) => at(mine.map((c) => c.by[k]!), share)) as Change
      return { face, named: right(mine), change: all(.5), half: { from: all(.25), to: all(.75) } }
    }),
    byLang: LANGS.filter((lang) => named.some((c) => c.lang === lang)).map((lang) => ({ lang, named: right(named.filter((c) => c.lang === lang)) })),
    instead: Object.fromEntries(FACES.map((m) => [m, Object.fromEntries(FACES.map((h) => [h, named.filter((c) => c.face === m && c.named === h).length]))])) as Record<Face, Record<Face, number>>,
  }
}
