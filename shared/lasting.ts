import lasting from '../docs/evidence/lasting.json' with { type: 'json' }
import held from '../docs/evidence/lasting-held.json' with { type: 'json' }
import whisper from '../docs/evidence/lasting-whisper.json' with { type: 'json' }
import { ACTED, changesOf, nearest, type ActedRow, type Clip } from './acted.ts'
import type { Tally } from './count.ts'
import { FACES, type Face } from './types.ts'

/** How the feeling was asked for: once at the start of the line, again for each sentence, or with each part spoken by itself. */
export type Ask = 'once' | 'each' | 'apart'
export const ASKS: readonly Ask[] = ['once', 'each', 'apart']
/** One third of a clip of a long line, in numbers. `lost` counts the words of the whole clip that did not come back as written. */
export type LastingRow = ActedRow & { ask: Ask | null; part: number; lost: number }
type Rows = { ran: string | null; rows: LastingRow[] }
export const LASTING = lasting as Rows
/** The same on nine other lines, written after the first run and before the second. */
export const LASTING_HELD = held as Rows
/** Whispered lines only, eighteen more. */
export const LASTING_WHISPER = whisper as Rows
export const PARTS = [1, 2, 3] as const

/** A third of a clip is as long as it is, so length says nothing here and is left out. */
const withoutLength = (c: Clip): Clip => ({ ...c, by: c.by.filter((_, k) => k !== 3) })

export type Lasting = { ask: Ask; named: Tally[]; byFace: { face: Face; named: Tally[] }[]; whole: Tally }

/** The rule learns from the short lines, then names the feeling in each third of the long ones. */
export function readLasting(rows = LASTING_HELD.rows, short = ACTED.rows): Lasting[] | null {
  if (!rows.length) return null
  const known = changesOf(short).map(withoutLength)
  return ASKS.map((ask) => {
    const parts = PARTS.map((part) => changesOf(rows.filter((r) => r.part === part && (r.ask === ask || r.face === null))).map(withoutLength).map((c) => ({ face: c.face, right: nearest(c, known, FACES) === c.face })))
    const count = (list: { right: boolean }[]): Tally => ({ right: list.filter((c) => c.right).length, total: list.length })
    const clips = rows.filter((r) => r.ask === ask && r.part === 1)
    const faces = FACES.filter((face) => clips.some((r) => r.face === face))
    return { ask, named: parts.map(count), byFace: faces.map((face) => ({ face, named: parts.map((p) => count(p.filter((c) => c.face === face))) })), whole: { right: clips.filter((r) => r.lost === 0).length, total: clips.length } }
  })
}
