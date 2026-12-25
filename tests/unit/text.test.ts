import { describe, expect, it } from 'vitest'
import type { Lang } from '../../shared/types.ts'
import { bn } from '../../src/text/bn.ts'
import { en, type Text } from '../../src/text/en.ts'
import { gu } from '../../src/text/gu.ts'
import { hi } from '../../src/text/hi.ts'
import { kn } from '../../src/text/kn.ts'
import { ml } from '../../src/text/ml.ts'
import { mr } from '../../src/text/mr.ts'
import { od } from '../../src/text/od.ts'
import { pa } from '../../src/text/pa.ts'
import { ta } from '../../src/text/ta.ts'
import { te } from '../../src/text/te.ts'

const SCRIPT: Record<Exclude<Lang, 'en-IN'>, [Text, RegExp]> = {
  'hi-IN': [hi, /\p{Script=Devanagari}/u], 'mr-IN': [mr, /\p{Script=Devanagari}/u], 'bn-IN': [bn, /\p{Script=Bengali}/u],
  'gu-IN': [gu, /\p{Script=Gujarati}/u], 'kn-IN': [kn, /\p{Script=Kannada}/u], 'ml-IN': [ml, /\p{Script=Malayalam}/u],
  'od-IN': [od, /\p{Script=Oriya}/u], 'pa-IN': [pa, /\p{Script=Gurmukhi}/u], 'ta-IN': [ta, /\p{Script=Tamil}/u], 'te-IN': [te, /\p{Script=Telugu}/u],
}
const flat = (t: object, at = ''): [string, string][] =>
  Object.entries(t).flatMap(([k, v]) => (typeof v === 'string' ? [[at + k, v] as [string, string]] : flat(v as object, `${at}${k}.`)))
const slots = (s: string): string[] => [...(s.match(/\{\w+\}/g) ?? [])].sort()

describe.each(Object.entries(SCRIPT))('the page in %s', (_, [text, script]) => {
  const lines = flat(text)
  const source = Object.fromEntries(flat(en))

  it('has every line, each in its own script', () => {
    expect(lines.map(([k]) => k).sort()).toEqual(Object.keys(source).sort())
    for (const [key, line] of lines) {
      // Letters of any other script are a slip. "AI" is the one Latin word.
      const others = [...line.replace(/\{\w+\}|\bAI\b/g, '')].filter((c) => /\p{L}|\p{M}/u.test(c) && !script.test(c) && !/\p{Script=Inherited}|\p{Script=Common}/u.test(c))
      expect(others, `${key}: ${line}`).toEqual([])
      expect(script.test(line), key).toBe(true)
    }
  })

  it('keeps the places for names and numbers', () => {
    // {name} may be left out: a name in the middle of a sentence bends grammar in some languages.
    for (const [key, line] of lines) {
      const wanted = slots(source[key]!).filter((s) => s !== '{name}' || slots(line).includes('{name}'))
      expect(slots(line), key).toEqual(wanted)
    }
  })

  it('uses four different words for the four faces', () => {
    expect(new Set(Object.values(text.faces)).size).toBe(4)
  })
})
