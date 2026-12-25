import { expect, test } from 'vitest'
import { langOf } from '../../shared/languages.ts'
import { nextThree, THREES, type Three } from '../../shared/threes.ts'
import { LOGO } from '../../src/print/logo.ts'

test('each word for three is written in the letters of its own language, and its numeral is drawn', () => {
  for (const t of THREES) {
    expect(`${t.id} ${langOf(t.word, 'en-IN')}`).toBe(`${t.id} ${t.lang}`)
    expect(LOGO[`three.${t.id}`].d).toMatch(/^M/)
  }
})

test('one box shows every script in turn, and never one that stands beside it', () => {
  let shown: Three[] = ['en', 'hi', 'ta']
  const seen = new Set<Three>()
  for (let i = 0; i < THREES.length; i++) {
    const now = nextThree(shown, 0)
    expect(shown).not.toContain(now)
    shown = [now, 'hi', 'ta']
    seen.add(now)
  }
  expect([...seen].sort()).toEqual(THREES.map((t) => t.id).filter((t) => t !== 'hi' && t !== 'ta').sort())
})
