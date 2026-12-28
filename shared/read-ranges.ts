import ranges from '../docs/evidence/ranges.json' with { type: 'json' }
import type { Tally } from './count.ts'
import type { Lang } from './types.ts'
import { asNumber, toWords } from './words.ts'

/** One line with a range such as "10-12". `dash`: as typed. Otherwise with the word for "to". */
export type RangeRow = { lang: Lang; n: number; dash: boolean; line: string; heard: string }
export const RANGES = ranges as { ran: string | null; rows: RangeRow[] }

/** Each range in the set has a number that ends in 0, so a voice that reads digit by digit has to say "zero". */
export const digitByDigit = (heard: string): boolean => toWords(heard).some((w) => asNumber(w) === '0')

/** How many clips were read digit by digit. */
export function readRanges(rows: RangeRow[] = RANGES.rows): { dash: Tally; word: Tally } {
  const count = (list: RangeRow[]): Tally => ({ right: list.filter((r) => digitByDigit(r.heard)).length, total: list.length })
  return { dash: count(rows.filter((r) => r.dash)), word: count(rows.filter((r) => !r.dash)) }
}
