import { ELEVEN, readEleven, type Eleven } from './evidence.ts'
import { compareWords } from './words.ts'

/**
 * The same clips, counted again by the word check as it is today. It has learned spellings since the test, some of them from
 * these very clips, so this number stands beside the first count and never in its place.
 */
export const recountEleven = (): Eleven | null =>
  readEleven(ELEVEN.rows.map((r) => {
    const now = compareWords(r.line, r.heard, r.face ?? undefined)
    return { ...r, missing: now.missing.length, added: now.added.length, changed: now.changed?.length ?? 0 }
  }))
