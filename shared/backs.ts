import back from '../docs/evidence/back.json' with { type: 'json' }
import type { Tally } from './count.ts'
import type { Lang } from './types.ts'

/**
 * One marked translation, read back into her language for a parent. `right`: does the translation say what she said?
 * `same`: what was shown when Sarvam 105B had both tries. `other`: when an open model had the second one. Null: nothing sure enough to show.
 */
export type BackRow = { id: string; by: string; from: Lang; to: Lang; right: boolean; his: string; same: string | null; other: string | null }
export const BACKS = back as { ran: string | null; rows: BackRow[] }

export type Backs = Record<'same' | 'other', { right: Tally; wrong: Tally }>
/** For how many translations was a reading back shown? */
export function readBacks(rows: BackRow[] = BACKS.rows): Backs {
  const shown = (who: 'same' | 'other', right: boolean): Tally => {
    const mine = rows.filter((r) => r.right === right)
    return { right: mine.filter((r) => r[who]).length, total: mine.length }
  }
  return { same: { right: shown('same', true), wrong: shown('same', false) }, other: { right: shown('other', true), wrong: shown('other', false) } }
}
