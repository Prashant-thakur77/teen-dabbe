import { describe, expect, it } from 'vitest'
import { langOf } from '../../shared/languages.ts'
import { SAID } from '../../shared/page-voice.ts'
import { LANGS, type Lang } from '../../shared/types.ts'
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
import { dayIn, langName, weekdayIn } from '../../src/text/index.tsx'
import { FACE_WORDS } from '../../src/ui/faceWords.ts'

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

  it('names the button that the sharing sentence speaks of', () => {
    expect(text.shareWhat).toContain(`"${text.notLike}"`)
  })

  it('uses four different words for the four faces', () => {
    expect(new Set(Object.values(text.faces)).size).toBe(4)
  })
})

describe('names of languages and days', () => {
  it.each(Object.entries(SCRIPT))('%s names every language in letters its reader knows', (page, [, script]) => {
    for (const l of LANGS) expect(langName(l, page as Lang), l).toMatch(script)
  })

  it('says the day before the month where people do', () => {
    const when = Date.UTC(2027, 0, 2, 6)
    expect(dayIn('en-IN', when)).toBe('2 January')
    expect(dayIn('pa-IN', when)).toBe('2 ਜਨਵਰੀ')
    expect(dayIn('od-IN', when)).toBe('2 ଜାନୁଆରୀ')
    expect(dayIn('bn-IN', when)).toMatch(/^2 /)
  })

  it('names every day of the week and every month in its own letters, also where the browser cannot', () => {
    for (const [lang, [, script]] of Object.entries(SCRIPT)) {
      const days = [0, 1, 2, 3, 4, 5, 6].flatMap((d) => [weekdayIn(lang as Lang, d, 'long'), weekdayIn(lang as Lang, d, 'short')])
      const months = Array.from({ length: 12 }, (_, m) => dayIn(lang as Lang, new Date(2027, m, 3).getTime()))
      expect(new Set(months).size).toBe(12)
      for (const name of [...days, ...months]) expect(name, lang).toMatch(script)
    }
    expect(weekdayIn('en-IN', 0, 'long')).toBe('Sunday')
    expect(weekdayIn('od-IN', 6, 'short')).toBe('ଶନି')
  })

  it('has the same word for a face on the English page and on the one in that language', () => {
    expect(FACE_WORDS).toEqual(Object.fromEntries(Object.entries(SCRIPT).map(([lang, [text]]) => [lang, text.faces])))
  })
})

describe('the language a line is in', () => {
  it.each([
    ['राजा आ गया', 'ta-IN', 'hi-IN'],
    ['राजा आला', 'mr-IN', 'mr-IN'],
    ['ராஜா வந்தார்', 'hi-IN', 'ta-IN'],
    ['ରାଜା ଆସିଲେ', 'od-IN', 'od-IN'],
    ['The king has come', 'en-IN', 'en-IN'],
    ['The king said अरे', 'en-IN', 'en-IN'],
    ['राजा said it', 'en-IN', 'en-IN'],
    ['राजा आ गया', 'en-IN', 'hi-IN'],
    ['raja aa gaya', 'hi-IN', 'hi-IN'],
    ['राजा का birthday है', 'hi-IN', 'hi-IN'],
    ['123!', 'te-IN', 'te-IN'],
  ] as const)('%s, picked %s, is %s', (line, picked, real) => {
    expect(langOf(line, picked)).toBe(real)
  })
})

describe('the questions a page reads out', () => {
  it('hold no name and no number, so one stored clip fits everybody', () => {
    for (const [text] of [[en], ...Object.values(SCRIPT)] as [Text][]) for (const key of SAID) expect(slots(text[key]), key).toEqual([])
  })
})
