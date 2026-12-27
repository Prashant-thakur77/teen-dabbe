import { existsSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { ELEVEN, isWhole } from '../../shared/evidence.ts'
import { deal, PLAY_LINES, ROUNDS, verdict } from '../../shared/play.ts'
import { FACES } from '../../shared/types.ts'
import { storyOf } from '../../shared/ways.ts'

test('the ear game plays every clip in which all words were heard, and no other', () => {
  const whole = ELEVEN.rows.filter((r) => r.face && isWhole(r)).map((r) => `${r.lang}-${r.n}-${r.face}`)
  expect(PLAY_LINES.flatMap((l) => Object.keys(l.files).map((f) => `${l.lang}-${l.n}-${f}`)).sort()).toEqual(whole.sort())
  const files = PLAY_LINES.flatMap((l) => Object.values(l.files))
  for (const f of files) expect(existsSync(`public/sample/play/${f}`), f).toBe(true)
  expect(readdirSync('public/sample/play').sort()).toEqual(files.sort())
})

test('ten rounds: ten languages, every feeling two or three times, always a clip', () => {
  for (let seed = 1; seed <= 300; seed++) {
    let s = seed
    const rounds = deal(() => (s = (s * 16807) % 2147483647) / 2147483647)
    expect(rounds).toHaveLength(ROUNDS)
    expect(new Set(rounds.map((r) => r.line.lang)).size).toBe(ROUNDS)
    for (const r of rounds) expect(r.line.files[r.face]).toBeTruthy()
    for (const f of FACES) {
      const n = rounds.filter((r) => r.face === f).length
      expect(n).toBeGreaterThanOrEqual(2)
      expect(n).toBeLessThanOrEqual(3)
    }
  }
})

test('a language with no clip of a feeling lends another feeling', () => {
  const only = [{ lang: 'hi-IN' as const, n: 1, voice: 'raja' as const, line: 'आम', files: { sad: 'x.mp3' } }]
  for (let i = 0; i < 20; i++) expect(deal(Math.random, only)[0]!.face).toBe('sad')
})

test('the card has a word for every result', () => {
  expect(new Set(Array.from({ length: 11 }, (_, n) => verdict(n))).size).toBe(4)
})

test('three lines tell 64 different stories', () => {
  const all = FACES.flatMap((a) => FACES.flatMap((b) => FACES.map((c) => storyOf([a, b, c]))))
  expect(new Set(all).size).toBe(64)
})
