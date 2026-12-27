import { describe, expect, it } from 'vitest'
import { CARRY, CARRY_BEFORE, CARRY_MARKS, readCarried, readTold, type CarryMark } from '../../shared/carried.ts'
import type { CarryRow, ToldRow } from '../../shared/evidence.ts'
import { textIn } from '../../src/text/index.tsx'
import { LANGS } from '../../shared/types.ts'

const row = (id: string, went: string, mayura: boolean, other: boolean, chat = 'என் cow'): CarryRow =>
  ({ id, to: 'ta-IN', line: 'मेरी गाय', went, chat, tried: [{ by: 'mayura', line: 'என் மாடு', passed: mayura }, { by: 'sarvam-translate', line: 'என் மாடு', passed: other }] }) as unknown as CarryRow
const mark = (id: string, mayura: boolean, other: boolean): CarryMark => ({ id, mayura, 'sarvam-translate': other, note: '' })

describe('what the translators and their guard did', () => {
  it('is counted from the rows and from the marks made without the guard’s answer in view', () => {
    expect(readCarried(
      [row('a', 'mayura', true, true), row('b', 'sarvam-translate', true, true, 'என் மாடு'), row('c', 'none', false, false)],
      [mark('a', true, true), mark('b', false, true), mark('c', true, false)],
    )).toEqual({
      lines: 3, each: { mayura: { right: 2, total: 3 }, 'sarvam-translate': { right: 2, total: 3 } }, good: { right: 3, total: 4 }, spoiled: { right: 1, total: 2 }, went: { right: 2, total: 2 }, alone: { right: 1, total: 2 }, foreign: 0, mixed: { right: 2, total: 3 },
    })
    expect(readCarried([], [])).toBeNull()
  })
  it('counts a line that crossed with letters he may not be able to read', () => {
    const mixed = { ...row('a', 'mayura', true, true), to: 'pa-IN', tried: [{ by: 'mayura', line: 'गिलਹਰੀ', passed: true }] } as CarryRow
    expect(readCarried([mixed], [mark('a', false, true)])!.foreign).toBe(1)
  })
  it('has a mark for every line that was tried', () => {
    for (const { rows, marks } of [{ rows: CARRY.rows, marks: CARRY_MARKS }, ...CARRY_BEFORE]) {
      expect(rows.map((r) => r.id).sort()).toEqual(marks.map((m) => m.id).sort())
      for (const r of rows) for (const t of r.tried) expect(marks.find((m) => m.id === r.id), `${r.id} ${t.by}`).toHaveProperty(t.by)
    }
  })
  it('counts the lines of a child who tells, and those that only sound like it', () => {
    const told = [{ told: true, noticed: true }, { told: true, noticed: false }, { told: false, noticed: false }] as ToldRow[]
    expect(readTold(told)).toEqual({ noticed: { right: 1, total: 2 }, left: { right: 1, total: 1 } })
    expect(readTold([])).toBeNull()
  })
})

describe('the answer to a child who tells', () => {
  it('stands in every language, with the number to call', async () => {
    for (const l of LANGS) {
      const t = await textIn(l)
      expect(t.tellSomeone.length, l).toBeGreaterThan(20)
      expect(t.tellHelp, l).toContain('1098')
    }
  })
})
