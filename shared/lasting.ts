import lasting from '../docs/evidence/lasting.json' with { type: 'json' }
import { ACTED, changesOf, nearest, type ActedRow, type Clip } from './acted.ts'
import type { Tally } from './count.ts'
import { FACES, type Face } from './types.ts'

/** How the feeling was asked for: once at the start of the line, or again for each sentence. */
export type Ask = 'once' | 'each'
export const ASKS: readonly Ask[] = ['once', 'each']
/** One third of a clip of a long line, in numbers. `lost` counts the words of the whole clip that did not come back as written. */
export type LastingRow = ActedRow & { ask: Ask | null; part: number; lost: number }
export const LASTING = lasting as { ran: string | null; rows: LastingRow[] }
export const PARTS = [1, 2, 3] as const

/** A third of a clip is as long as it is, so length says nothing here and is left out. */
const withoutLength = (c: Clip): Clip => ({ ...c, by: c.by.filter((_, k) => k !== 3) })

export type Lasting = { ask: Ask; named: Tally[]; byFace: { face: Face; named: Tally[] }[]; whole: Tally }

/** The rule learns from the short lines, then names the feeling in each third of the long ones. */
export function readLasting(rows = LASTING.rows, short = ACTED.rows): Lasting[] | null {
  if (!rows.length) return null
  const known = changesOf(short).map(withoutLength)
  return ASKS.map((ask) => {
    const parts = PARTS.map((part) => changesOf(rows.filter((r) => r.part === part && (r.ask === ask || r.face === null))).map(withoutLength).map((c) => ({ face: c.face, right: nearest(c, known, FACES) === c.face })))
    const count = (list: { right: boolean }[]): Tally => ({ right: list.filter((c) => c.right).length, total: list.length })
    const clips = rows.filter((r) => r.ask === ask && r.part === 1)
    return { ask, named: parts.map(count), byFace: FACES.map((face) => ({ face, named: parts.map((p) => count(p.filter((c) => c.face === face))) })), whole: { right: clips.filter((r) => r.lost === 0).length, total: clips.length } }
  })
}
