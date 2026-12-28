import { describe, expect, it } from 'vitest'
import { goOrNoGo, wilson } from '../../shared/count.ts'
import { cleanLine, withFeeling } from '../../shared/line.ts'
import { armFor, FITTING, HOME, NEUTRAL } from '../../shared/lines.ts'
import { judgeListening } from '../../shared/sure.ts'
import { FACES, LIMITS } from '../../shared/types.ts'

describe('cleanLine', () => {
  it('removes stage directions a visitor types', () => {
    expect(cleanLine('<shout>राजा [CRY] आ गया</shout>', 'hi-IN').line).toBe('राजा आ गया।')
    expect(cleanLine('<angry>', 'en-IN').line).toBe('')
    expect(cleanLine('go [LAUGH', 'en-IN').line).toBe('go LAUGH.')
  })
  it('takes away a sign and never her words', () => {
    expect(cleanLine('I love you <3 Nani, come home', 'en-IN').line).toBe('I love you Nani, come home.')
    expect(cleanLine('मेरे पास 2 < 5 आम हैं और राजा रोया', 'hi-IN').line).toBe('मेरे पास 2 5 आम हैं और राजा रोया।')
    expect(cleanLine('मेरा (बड़ा) आम [खो] गया', 'hi-IN').line).toBe('मेरा बड़ा आम खो गया।')
    expect(cleanLine('Call me (9811054321)', 'en-IN').line).toBe('Call me 9811054321.')
  })

  it('writes the word for "to" between the ends of a range, because the voice reads a dash digit by digit', () => {
    expect(cleanLine('मेले में 10-12 दोस्त आए', 'hi-IN').line).toBe('मेले में 10 से 12 दोस्त आए।')
    expect(cleanLine('मेले में १०–१२ दोस्त आए', 'hi-IN').line).toBe('मेले में १० से १२ दोस्त आए।')
    expect(cleanLine('The bus came in 5 - 10 minutes', 'en-IN').line).toBe('The bus came in 5 to 10 minutes.')
    expect(cleanLine('বাস 10-15টা', 'bn-IN').line).toBe('বাস 10 থেকে 15টা।')
    expect(cleanLine('બસ 10-15 મિનિટમાં આવી', 'gu-IN').line).toBe('બસ 10થી 15 મિનિટમાં આવી.')
    // People say "two three laddoos". A score, a date, a phone number and a model of a car are no ranges.
    for (const l of ['The lion ate 2-3 laddoos.', 'We won 21-10.', 'Born on 10-12-2020.', 'Call 98110-54321.', 'Call 022-2345-6789.', 'My car is an A10-12.', 'At 5:30-10:45.'])
      expect(cleanLine(l, 'en-IN').line).toBe(l)
  })
  it('does not cut a number at its point', () => {
    expect(withFeeling('मेरे पास 3.5 रुपये हैं।', 'angry')).toBe('<angry>मेरे पास 3.5 रुपये हैं।')
  })
  it('adds the end mark of the language once', () => {
    expect(cleanLine('राजा आ गया', 'hi-IN').line).toBe('राजा आ गया।')
    expect(cleanLine('राजा आ गया!', 'hi-IN').line).toBe('राजा आ गया!')
    expect(cleanLine('ராஜா வந்தார்', 'ta-IN').line).toBe('ராஜா வந்தார்.')
  })
  it('ends a plain question with a question mark, unless somebody wrote another mark', () => {
    for (const [line, lang] of [['मेरा आम कहाँ गया', 'hi-IN'], ['என் மாம்பழம் எங்கே போச்சு', 'ta-IN'], ['আমার আম কোথায় গেল', 'bn-IN'], ['where is my mango', 'en-IN']] as const) expect(cleanLine(line, lang).line).toBe(`${line}?`)
    expect(cleanLine('मेरा आम कहाँ गया!', 'hi-IN').line).toBe('मेरा आम कहाँ गया!')
    expect(cleanLine('कितना मीठा आम है', 'hi-IN').line).toBe('कितना मीठा आम है।')
    expect(cleanLine('I know where it is', 'en-IN').line).toBe('I know where it is.')
    for (const l of ['When the king came he cried', 'what a big mango', 'how big it is']) expect(cleanLine(l, 'en-IN').line).toBe(`${l}.`)
    for (const l of ['when did the king come', 'what is that', 'how many mangoes are there', 'how are you', 'who ate it']) expect(cleanLine(l, 'en-IN').line).toBe(`${l}?`)
    expect(cleanLine('मुझे पता है वो कहाँ है', 'hi-IN').line).toBe('मुझे पता है वो कहाँ है।')
    expect(cleanLine('तुम्हें पता है वो कहाँ है', 'hi-IN').line).toBe('तुम्हें पता है वो कहाँ है?')
  })
  it('is empty when there are no words', () => {
    expect(cleanLine(' !!! 🥭 ', 'hi-IN').line).toBe('')
  })
  it('cuts long lines at a word', () => {
    const { line, cut } = cleanLine('mango '.repeat(60), 'en-IN')
    expect(cut).toBe(true)
    expect([...line].length).toBeLessThanOrEqual(LIMITS.line + 1)
    expect(line.endsWith('mango.')).toBe(true)
  })
})

describe('withFeeling', () => {
  it('puts one feeling before each sentence', () => {
    expect(withFeeling('राजा आ गया।', 'angry')).toBe('<angry>राजा आ गया।')
    expect(withFeeling('अरे! यह क्या है?', 'sad')).toBe('<sad>अरे! <sad>यह क्या है?')
  })
  it('laughs once, at the end', () => {
    expect(withFeeling('अरे! आम!', 'laugh')).toBe('<happy>अरे! <happy>आम! [LAUGH]')
  })
})

describe('sure or not', () => {
  const said = { text: 'राजा आ गया', lang: 'hi-IN', langProbability: 0.98 }
  it('is sure when two listens agree', () => {
    expect(judgeListening(said, said, 'hi-IN', 1.4)).toEqual({ sure: true, why: 'ok', apart: [] })
  })
  it('says why it is not', () => {
    const why = (a: string, b: string, lang = 'hi-IN', p = 0.9, s = 1.4) =>
      judgeListening({ text: a }, { text: b, lang, langProbability: p }, 'hi-IN', s).why
    expect(why('', '')).toBe('no_words')
    expect(why('राजा आ गया', 'बाजा बज गया')).toBe('two_answers')
    expect(why('राजा आ गया', 'ராஜா வந்தார்', 'ta-IN')).toBe('other_language')
    expect(why('राजा आ गया', 'राजा आ गया', 'mr-IN', 0.3)).toBe('ok')
    expect(why('राजा आ गया', 'राजा आ गया', 'hi-IN', 0.9, 12)).toBe('odd_speed')
    expect(why('राजा आ गया', 'राजा आ गया', 'hi-IN', 0.9, 0.3)).toBe('odd_speed')
    expect(why('', 'राजा')).toBe('two_answers')
  })
  it('is never sure when one of them lost a word or heard another, however long the line is', () => {
    const long = 'राजा ने अपनी बड़ी लाल टोपी में से एक मीठा आम निकाला और नहीं खाया'
    expect(judgeListening({ text: long }, { text: long.replace('नहीं ', ''), lang: 'hi-IN' }, 'hi-IN', 6)).toEqual({ sure: false, why: 'two_answers', apart: [[['नहीं'], []]] })
    expect(judgeListening({ text: long }, { text: long.replace('खाया', 'खोया'), lang: 'hi-IN' }, 'hi-IN', 6)).toMatchObject({ sure: false, apart: [[['खाया'], ['खोया']]] })
  })
})

describe('counting', () => {
  it.each([
    [36, 60, 0.4737, 0.7143],
    [0, 10, 0, 0.2775],
    [10, 10, 0.7225, 1],
    [15, 60, 0.1578, 0.3723],
    [1, 2, 0.0945, 0.9055],
  ])('%i of %i', (right, total, low, high) => {
    const r = wilson(right, total)
    expect(r.low).toBeCloseTo(low, 3)
    expect(r.high).toBeCloseTo(high, 3)
  })
  it('follows the rule fixed before the test', () => {
    expect(goOrNoGo({ right: 36, total: 60 }, { right: 20, total: 60 })).toBe('GO')
    expect(goOrNoGo({ right: 35, total: 60 }, { right: 20, total: 60 })).toBe('NO-GO')
    expect(goOrNoGo({ right: 40, total: 60 }, { right: 40, total: 60 })).toBe('NO-GO')
    expect(goOrNoGo({ right: 30, total: 40 }, { right: 10, total: 40 })).toBe('NOT ENOUGH')
  })
})

describe('listening test balance', () => {
  const seats = Array.from({ length: 10 }, (_, i) => i)
  it('gives each voice each face once', () => {
    expect(new Set(FITTING.map((l) => `${l.face}:${l.voice}`)).size).toBe(12)
  })
  it('gives every listener six and six, two and two inside each voice', () => {
    for (const seat of seats) {
      expect(FITTING.filter((l) => armFor(seat, l) === 'latest')).toHaveLength(6)
      for (const voice of ['raja', 'billi', 'dost']) {
        expect(FITTING.filter((l) => l.voice === voice && armFor(seat, l) === 'latest')).toHaveLength(2)
      }
    }
  })
  it('plays every line five times each way over ten listeners', () => {
    for (const l of FITTING) expect(seats.filter((s) => armFor(s, l) === 'latest')).toHaveLength(5)
  })
  it('gives every face fifteen performed guesses', () => {
    for (const face of FACES) {
      const n = FITTING.filter((l) => l.face === face).flatMap((l) => seats.filter((s) => armFor(s, l) === 'latest')).length
      expect(n).toBe(15)
    }
  })
  it('never repeats a line between the sets', () => {
    const all = [...HOME, ...FITTING, ...NEUTRAL].map((l) => l.line)
    expect(new Set(all).size).toBe(all.length)
  })
  it('keeps every line unchanged by cleaning', () => {
    for (const l of [...HOME, ...FITTING, ...NEUTRAL]) expect(cleanLine(l.line, 'hi-IN').line).toBe(l.line)
  })
})
