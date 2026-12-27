import { describe, expect, it } from 'vitest'
import set from '../../docs/evidence/ask-set.json' with { type: 'json' }
import { asksHerOwn, asksOurExample, HMM, offersChoice, oneQuestion, sameAgain, speaksAsHer, withoutHmm } from '../../shared/question.ts'
import { LANGS, type Lang } from '../../shared/types.ts'

describe('one question', () => {
  it('lets a plain question through and tidies its edges', () => {
    expect(oneQuestion('  "आम  कहाँ गया?" ', 'hi-IN')).toBe('आम कहाँ गया?')
    expect(oneQuestion('Where is the mango now?', 'en-IN')).toBe('Where is the mango now?')
    expect(oneQuestion('राजा की टोपी में टोपी में आम किसने रखा?', 'hi-IN')).toBeNull()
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

describe('a listener', () => {
  it.each(['मेरी बिल्ली कहाँ गई?', 'Where did my cat go?', 'என் பூனை எங்கே போனது?', 'আমার বিড়াল কোথায় গেল?', 'माझी मांजर कुठे गेली?', 'ನನ್ನ ಬೆಕ್ಕು ಎಲ್ಲಿ ಹೋಯಿತು?', 'എന്റെ പൂച്ച എവിടെ പോയി?'])('does not say %s', (q) => expect(speaksAsHer(q)).toBe(true))
  it.each(['बिल्ली अब क्या करेगी?', 'What will the cat do now?', 'பூனை என்ன செய்யும்?', 'பூனை எங்கே போனது?', 'বিড়াল কী করবে?'])('may say %s', (q) => expect(speaksAsHer(q)).toBe(false))
  it('knows the same question when it is a word longer, or has one other word', () => {
    expect(sameAgain('मेरी बिल्ली कहाँ चली गई?', ['मेरी बिल्ली कहाँ गई?'])).toBe(true)
    expect(sameAgain('What will the king eat now?', ['What will the king eat then?'])).toBe(true)
    expect(sameAgain('राजा कहाँ गया?', ['आम कहाँ गया?'])).toBe(false)
    expect(sameAgain('What is in the box?', ['Who sits on the big box?'])).toBe(false)
    expect(sameAgain('What is in the box?', [])).toBe(false)
  })
  it('turns down the goat of our own instructions, unless she has one', () => {
    expect(asksOurExample('What will the goat do now?', ['Nobody can see me now.'])).toBe(true)
    expect(asksOurExample('What will the goat do now?', ['The goat ate my homework.'])).toBe(false)
    expect(asksOurExample('बकरी क्यों गाती है?', ['शेर सो रहा है।'])).toBe(true)
    expect(asksOurExample('யார் ஆடும்?', ['ராஜா வந்தார்.'])).toBe(false)
  })
  it('does not ask her own question back', () => {
    expect(asksHerOwn('Why does the moon follow us?', 'Why is the moon following us?')).toBe(true)
    expect(asksHerOwn('आम कहाँ गया?', 'मेरा आम कहाँ गया?')).toBe(true)
    expect(asksHerOwn('राजा आम को कहाँ ढूँढेगा?', 'मेरा आम कहाँ गया?')).toBe(false)
    // What she only told may be asked about in her words.
    expect(asksHerOwn('Why does the goat sing?', 'The goat sings.')).toBe(false)
  })
  it('takes its small sound off again', () => {
    expect(withoutHmm('हूँ! आम कहाँ है?', 'hi-IN')).toBe('आम कहाँ है?')
    expect(withoutHmm('आम कहाँ है?', 'hi-IN')).toBe('आम कहाँ है?')
  })
})

describe('a choice of two', () => {
  it.each(['दरवाज़ा बड़ा है या छोटा?', 'Is the train big or small?', 'பெரியதா அல்லது சிறியதா?'])('is seen in %s', (q) => expect(offersChoice(q)).toBe(true))
  it.each(['आम कहाँ गया?', 'Where is the orange?', 'शेर अब क्या करेगा?'])('is not seen in %s', (q) => expect(offersChoice(q)).toBe(false))
})
