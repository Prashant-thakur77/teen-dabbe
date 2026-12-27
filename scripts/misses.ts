import { readFileSync, writeFileSync } from 'node:fs'
import { CARRY, CARRY_MARKS, readCarried } from '../shared/carried.ts'
import { afterRetry, FIT, GUARD, SILENT, WORDS } from '../shared/evidence.ts'
import { FITTING, NEUTRAL } from '../shared/lines.ts'
import { at } from './where.ts'

type Spoiled = { id: string; original: string; translation: string; note?: string }

/** A note speaks of all three translators, one after the other. This is what it says of the one that was used. */
const ofOne = (note: string, by: string): string =>
  note.includes(`did not agree about ${by}`) ? 'the two who marked it did not agree' : (note.split(/; (?=[a-z0-9-]+: |the two )/).find((n) => n.startsWith(`${by}: `))?.slice(by.length + 2) ?? note)

/** Every case that went wrong in the saved runs, in words, so that the results page can name it. */
export function misses() {
  const said = JSON.parse(readFileSync(at('docs/evidence/guard-set.json'), 'utf8')) as Spoiled[] | { rows: Spoiled[] }
  const pairs = Array.isArray(said) ? said : said.rows
  const line = (id: string) => [...FITTING, ...NEUTRAL].find((l) => l.id === id)!.english
  const off = WORDS.rows.filter((r) => r.missing + r.added + r.changed > 0)
  const named = (rows: typeof off) => rows.map((r) => ({ line: line(r.line), face: r.face }))
  const wrong = (good: boolean) =>
    GUARD.rows.filter((r) => r.half === 'held' && r.good === good && r.passed !== good).map((r) => {
      const { original, translation, note = '' } = pairs.find((p) => p.id === r.id)!
      return { original, translation, note }
    })
  const { went, spoiled } = readCarried()!
  const marks = new Map(CARRY_MARKS.map((m) => [m.id, m]))
  return {
    /** Real lines that crossed and did not say what she said, with what was wrong. And how many wrong translations the guard stopped. */
    crossed: { ...went, wrong: CARRY.rows.filter((r) => r.went !== 'none' && !marks.get(r.id)![r.went]).map((r) => ({ original: r.line, from: r.from, to: r.to, note: ofOne(marks.get(r.id)!.note, r.went) })) },
    stopped: spoiled,
    first: named(off.filter((r) => r.take === 1)),
    kept: named(afterRetry(WORDS.rows).filter((r) => off.includes(r))),
    silent: SILENT.rows.filter((r) => !r.silent).map(({ clip, heard }) => ({ clip, heard })),
    spoiled: wrong(false),
    good: wrong(true),
    unfit: FIT.rows.filter((r) => !r.fit && r.passed).length,
    ordinary: FIT.rows.filter((r) => r.fit && !r.passed).length,
  }
}

export const saveMisses = (): void => writeFileSync(at('shared/misses.json'), JSON.stringify(misses(), null, 1) + '\n')
