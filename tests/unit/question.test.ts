import { describe, expect, it } from 'vitest'
import set from '../../docs/evidence/ask-set.json' with { type: 'json' }
import { HMM, offersChoice, oneQuestion } from '../../shared/question.ts'
import { LANGS, type Lang } from '../../shared/types.ts'

describe('one question', () => {
  it('lets a plain question through and tidies its edges', () => {
    expect(oneQuestion('  "आम  कहाँ गया?" ', 'hi-IN')).toBe('आम कहाँ गया?')
    expect(oneQuestion('Where is the mango now?', 'en-IN')).toBe('Where is the mango now?')
    expect(oneQuestion('மாம்பழம் எங்கே போனது?', 'ta-IN')).toBe('மாம்பழம் எங்கே போனது?')
    // Marathi and Hindi share their letters.
    expect(oneQuestion('आंबा कुठे गेला?', 'mr-IN')).toBe('आंबा कुठे गेला?')
  })
  it.each([
    ['', 'hi-IN'], ['क्यों?', 'hi-IN'], ['आम खो गया। कहाँ गया?', 'hi-IN'], ['कहाँ गया? किसने लिया?', 'hi-IN'], ['वह चला गया', 'hi-IN'],
    ['Where did it go?', 'hi-IN'], ['आम कहाँ गया?', 'ta-IN'], ['आम कहाँ गया?', 'en-IN'], ['राजा का mango कहाँ गया?', 'hi-IN'],
    ['Sure! Where did it go?', 'en-IN'], ['Question: where did it go?', 'en-IN'], ['<happy>Where did it go?', 'en-IN'], ['*Where* did it go?', 'en-IN'],
  ] as [string, Lang][])('turns down %j for %s', (raw, lang) => expect(oneQuestion(raw, lang)).toBeNull())
  it('has a listening sound for every language, in its letters', () => {
    for (const l of LANGS) expect(HMM[l]).toMatch(l === 'en-IN' ? /^Hmm!$/ : /^\P{Script=Latin}+!$/u)
  })
  it('would pass every question of the test set on to the guard, good and spoiled alike', () => {
    expect(set).toHaveLength(40)
    // One of them is a statement with a tag, which has a comma and still reads as one question.
    for (const { question, lang } of set) expect(oneQuestion(question, lang as Lang)).toBe(question)
  })
})

describe('a choice of two', () => {
  it.each(['दरवाज़ा बड़ा है या छोटा?', 'Is the train big or small?', 'பெரியதா அல்லது சிறியதா?'])('is seen in %s', (q) => expect(offersChoice(q)).toBe(true))
  it.each(['आम कहाँ गया?', 'Where is the orange?', 'शेर अब क्या करेगा?'])('is not seen in %s', (q) => expect(offersChoice(q)).toBe(false))
})
