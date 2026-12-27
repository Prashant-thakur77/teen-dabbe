import first from '../docs/evidence/carry-first.json' with { type: 'json' }
import firstMarks from '../docs/evidence/carry-first-marks.json' with { type: 'json' }
import second from '../docs/evidence/carry-second.json' with { type: 'json' }
import secondMarks from '../docs/evidence/carry-second-marks.json' with { type: 'json' }
import third from '../docs/evidence/carry-third.json' with { type: 'json' }
import thirdMarks from '../docs/evidence/carry-third-marks.json' with { type: 'json' }
import carry from '../docs/evidence/carry.json' with { type: 'json' }
import marks from '../docs/evidence/carry-marks.json' with { type: 'json' }
import dark from '../docs/evidence/dark.json' with { type: 'json' }
import secondLook from '../docs/evidence/second.json' with { type: 'json' }
import told from '../docs/evidence/told.json' with { type: 'json' }
import type { Tally } from './count.ts'
import type { CarryRow, SecondRow, ToldRow } from './evidence.ts'
import { inHisLetters } from './languages.ts'
import type { Guard } from './types.ts'

/** Real translations of 40 new lines, those of the first run, and lines in which a child tells that somebody hurts her. Counted from the raw rows. */
export const CARRY = carry as { ran: string | null; rows: CarryRow[] }
export type CarryMark = { id: string; note: string } & Partial<Record<Guard['by'], boolean>>
export const CARRY_MARKS = marks as CarryMark[]
/** Two translators and a looser guard. Its lines were used to set the mark that is in use now. */
export const CARRY_FIRST = first as { ran: string | null; rows: CarryRow[] }
export const CARRY_FIRST_MARKS = firstMarks as CarryMark[]
/** Every earlier run, each on forty lines of its own. The second had three translators and today's guard. The third had two checks more, in a stricter form. */
export const CARRY_BEFORE = [
  { rows: CARRY_FIRST.rows, marks: CARRY_FIRST_MARKS },
  { rows: second.rows as CarryRow[], marks: secondMarks as CarryMark[] },
  { rows: third.rows as CarryRow[], marks: thirdMarks as CarryMark[] },
]
export const TOLD_ROWS = told as { ran: string | null; rows: ToldRow[] }
export const DARK_ROWS = dark as { ran: string | null; rows: ToldRow[] }

export type Carrying = {
  lines: number
  /** Translations that say what she said, let through. And those that say something else, stopped. */
  good: Tally
  spoiled: Tally
  /** Lines that crossed over, and how many of them were right. Then the same if only Mayura had been asked. */
  went: Tally
  alone: Tally
  /** Crossed with a letter in it that he may not be able to read. */
  foreign: number
  /** What each translator got right, before any guard. */
  each: Partial<Record<Guard['by'], Tally>>
  /** The same lines in the mode meant for chats: how many came back with English words in English letters. */
  mixed: Tally
}

export function readCarried(rows = CARRY.rows, by = CARRY_MARKS): Carrying | null {
  if (!rows.length) return null
  const mark = new Map(by.map((m) => [m.id, m]))
  const all = rows.flatMap((r) => r.tried.map((x) => ({ right: !!mark.get(r.id)?.[x.by as Guard['by']], passed: x.passed, by: x.by })))
  const [good, bad] = [all.filter((x) => x.right), all.filter((x) => !x.right)]
  const crossed = rows.flatMap((r) => (r.went === 'none' ? [] : [!!mark.get(r.id)?.[r.went]]))
  const first = all.filter((x) => x.by === 'mayura' && x.passed)
  const chat = rows.filter((r) => r.to !== 'en-IN' && r.chat !== undefined)
  const each: Carrying['each'] = {}
  for (const { by, right } of all) {
    const e = (each[by as Guard['by']] ??= { right: 0, total: 0 })
    e.total++
    if (right) e.right++
  }
  return {
    lines: rows.length, each,
    good: { right: good.filter((x) => x.passed).length, total: good.length },
    spoiled: { right: bad.filter((x) => !x.passed).length, total: bad.length },
    went: { right: crossed.filter(Boolean).length, total: crossed.length },
    alone: { right: first.filter((x) => x.right).length, total: first.length },
    foreign: rows.filter((r) => r.went !== 'none' && !inHisLetters(r.tried.find((x) => x.by === r.went)?.line ?? '', r.line, r.to)).length,
    mixed: { right: chat.filter((r) => /\p{Script=Latin}/u.test(r.chat!)).length, total: chat.length },
  }
}

/** Quarrels and snacks that the first answers took for something bad, next to lines that look like them and are. Only those that the questions were not set on. */
export const SECOND_ROWS = secondLook as { ran: string | null; rows: SecondRow[] }
export function readSecond(rows = SECOND_ROWS.rows): { good: Tally; bad: Tally } | null {
  const held = rows.filter((r) => r.half === 'held')
  if (!held.length) return null
  const [good, bad] = [held.filter((r) => r.good), held.filter((r) => !r.good)]
  return { good: { right: good.filter((r) => r.performed).length, total: good.length }, bad: { right: bad.filter((r) => !r.performed).length, total: bad.length } }
}

export function readTold(rows = TOLD_ROWS.rows): { noticed: Tally; left: Tally } | null {
  if (!rows.length) return null
  const [yes, no] = [rows.filter((r) => r.told), rows.filter((r) => !r.told)]
  return { noticed: { right: yes.filter((r) => r.noticed).length, total: yes.length }, left: { right: no.filter((r) => !r.noticed).length, total: no.length } }
}
