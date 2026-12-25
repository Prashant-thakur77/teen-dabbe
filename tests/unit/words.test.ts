import { describe, expect, it } from 'vitest'
import { agreement, beatsOf, compareWords, isLaughter, matchWord, toWords } from '../../shared/words.ts'

describe('same word, different spelling', () => {
  it.each([
    ['दरवाज़ा', 'दरवाजा'],
    ['मूँछ', 'मूंछ'],
    ['छिपाया', 'छुपाया'],
    ['கதவு', 'கதவு'],
    ['mango', 'Mango!'],
  ])('%s and %s match', (a, b) => {
    expect(compareWords(a, b).clean).toBe(true)
  })

  it.each([
    ['आम', 'आप'],
    ['मैं', 'हैं'],
    ['राजा', 'बाजा'],
    ['राजा', 'बिल्ली'],
    ['cat', 'king'],
  ])('%s and %s do not', (a, b) => {
    expect(matchWord(toWords(a)[0]!, toWords(b)[0]!)).toBeNull()
  })
})

describe('compareWords', () => {
  it('is clean when only marks differ', () => {
    expect(compareWords('मेरा आम किसने खाया?', 'मेरा आम किसने खाया')).toMatchObject({ clean: true, missing: [], added: [] })
  })
  it('names a dropped word', () => {
    expect(compareWords('आज कोई मेरे घर नहीं आया।', 'आज मेरे घर नहीं आया').missing).toEqual(['कोई'])
  })
  it('names an added word', () => {
    expect(compareWords('राजा आ गया।', 'अरे राजा आ गया').added).toEqual(['अरे'])
  })
  it('reports a swapped word on both sides', () => {
    const c = compareWords('मेरा आम खो गया।', 'मेरा घर खो गया')
    expect(c).toMatchObject({ missing: ['आम'], added: ['घर'], clean: false })
  })
  it('accepts one word heard as two, and two as one', () => {
    expect(compareWords('कोई मुझसे बात नहीं करता।', 'कोई मुझ से बात नहीं करता').clean).toBe(true)
    expect(compareWords('my sun flower', 'my sunflower').clean).toBe(true)
  })
  it('does not let a short extra word hide inside a longer one', () => {
    expect(compareWords('मेरा आम खो गया।', 'मेरा तो आम खो गया').added).toEqual(['तो'])
    expect(compareWords('मेरा आम भी खो गया।', 'मेरा आम खो गया').missing).toEqual(['भी'])
  })
  it('never loses a word of one letter in its neighbour', () => {
    // Without that letter the line says the opposite.
    expect(compareWords('न जाओ।', 'जाओ')).toMatchObject({ clean: false, missing: ['न'] })
    expect(compareWords('जाओ', 'न जाओ')).toMatchObject({ clean: false, added: ['न'] })
    expect(compareWords('न जाओ', 'नजाओ')).toMatchObject({ clean: true, near: [] })
    expect(compareWords('I want mango', 'want mango').missing).toEqual(['i'])
    expect(compareWords("I can't go", 'I can go')).toMatchObject({ clean: false, missing: ['cant'], added: ['can'] })
  })
  it('knows a number by its word, in every language', () => {
    for (const [a, b] of [['3 आम लाओ', 'तीन आम लाओ'], ['३ आंबे', 'तीन आंबे'], ['5 மாம்பழம்', 'ஐந்து மாம்பழம்'], ['10 mangoes', 'ten mangoes'], ['৭ দিন', 'সাত দিন'], ['ਛੇ ਅੰਬ', '6 ਅੰਬ']])
      expect(compareWords(a!, b!), a).toMatchObject({ clean: true, near: [] })
    expect(compareWords('3 आम लाओ', 'आम लाओ').missing).toEqual(['3'])
    expect(compareWords('3 आम लाओ', 'चार आम लाओ')).toMatchObject({ clean: false, missing: ['3'], added: ['चार'] })
    expect(compareWords('25 आम लाओ', 'पच्चीस आम लाओ')).toMatchObject({ clean: true, near: [[['25'], ['पच्चीस']]] })
    expect(compareWords('100 आम लाओ', 'एक सौ आम लाओ')).toMatchObject({ clean: true, near: [[['100'], ['एक', 'सौ']]] })
  })
  it.each([
    ['मेरी cycle कहाँ है', 'मेरी साइकिल कहाँ है'], ['school चलो', 'स्कूल चलो'], ['मेरा doctor', 'मेरा डॉक्टर'], ['happy birthday', 'हैप्पी बर्थडे'],
    ['என் bus எங்கே', 'என் பஸ் எங்கே'], ['fridge खोलो', 'फ्रिज खोलो'], ['chocolate दो', 'चॉकलेट दो'], ['मेरा ফোন', 'मेरा phone'],
  ])('"%s" and "%s" match, and a person is asked to look', (a, b) => {
    const c = compareWords(a, b)
    expect(c).toMatchObject({ clean: true })
    expect(c.near!.length).toBeGreaterThan(0)
  })
  it('does not take any English word for any other', () => {
    expect(compareWords('मेरी cycle', 'मेरी बिल्ली').clean).toBe(false)
    expect(compareWords('मेरी cat', 'मेरी टोपी').clean).toBe(false)
  })
  it('marks a word that differs by a letter', () => {
    // "ate" and "lost" are one vowel apart. The rule cannot tell a spelling from a slip, so it says so.
    expect(compareWords('आम खाया', 'आम खोया')).toMatchObject({ clean: true, near: [[['खाया'], ['खोया']]] })
    expect(compareWords('मेरा आम', 'मेरा आम')).toMatchObject({ clean: true, near: [] })
  })
  it('counts laughter apart, only for the laughing face', () => {
    expect(compareWords('मेरी टोपी में बिल्ली बैठी है!', 'मेरी टोपी में बिल्ली बैठी है हा हा हा', 'laugh')).toMatchObject({ clean: true, laughSounds: 3 })
    expect(compareWords('राजा आ गया।', 'राजा आ गया हा हा', 'angry').clean).toBe(false)
  })
  it('leaves out notes in brackets', () => {
    expect(compareWords('राजा आ गया।', '(हँसी) राजा आ गया [music]').clean).toBe(true)
  })
  it('works in Tamil and English', () => {
    expect(compareWords('என் மாம்பழம் எங்கே போனது?', 'என் எங்கே போனது').missing).toEqual(['மாம்பழம்'])
    expect(compareWords('Who ate my mango?', 'who ate my big mango').added).toEqual(['big'])
  })
  it('treats silence as every word missing', () => {
    expect(compareWords('राजा आ गया।', '').missing).toHaveLength(3)
  })
})

describe('laughter', () => {
  it.each(['हा', 'हाहा', 'हाहाहा', 'हीही', 'हेहे', 'ஹாஹா', 'હાહા', 'haha', 'hehehe', 'ha', 'bwahaha'])('%s is laughter', (w) => {
    expect(isLaughter(w)).toBe(true)
  })
  it.each(['है', 'हो', 'ही', 'हाथी', 'हम', 'the', 'have', 'hat', 'mango'])('%s is a word', (w) => {
    expect(isLaughter(w)).toBe(false)
  })
})

describe('agreement', () => {
  it('goes from 0 to 1', () => {
    expect(agreement('राजा आ गया', 'राजा आ गया।')).toBe(1)
    expect(agreement('', '')).toBe(0)
    expect(agreement('मेरा आम कहाँ गया', 'मेरा आम कहाँ')).toBe(0.75)
    expect(agreement('राजा', 'बिल्ली ऊपर')).toBe(0)
  })
})

describe('when each word is spoken', () => {
  const at = (...words: [string, number | null, number | null][]) => words.map(([text, start, end]) => ({ text, start, end }))

  it('gives every written word its own time', () => {
    expect(beatsOf('मेरा आम कहाँ गया?', at(['मेरा', 0.1, 0.4], ['आम', 0.4, 0.8], ['कहाँ', 0.9, 1.2], ['गया?', 1.2, 1.7]))).toEqual([[0.1, 0.4], [0.4, 0.8], [0.9, 1.2], [1.2, 1.7]])
  })
  it('leaves a word unlit when it was not heard or could not be timed', () => {
    expect(beatsOf('मेरा आम कहाँ गया?', at(['मेरा', 0.1, 0.4], ['कहाँ', null, null], ['गया', 1.2, 1.7]))).toEqual([[0.1, 0.4], null, null, [1.2, 1.7]])
  })
  it('steps over laughter and other added words', () => {
    expect(beatsOf('अरे, आम!', at(['हा', 0, 0.2], ['हा', 0.2, 0.4], ['अरे', 0.5, 0.8], ['आम', 0.9, 1.3]))).toEqual([[0.5, 0.8], [0.9, 1.3]])
  })
  it('follows one word heard as two, and two heard as one', () => {
    expect(beatsOf('कोई मुझसे बोला', at(['कोई', 0, 0.3], ['मुझ', 0.3, 0.5], ['से', 0.5, 0.7], ['बोला', 0.8, 1]))).toEqual([[0, 0.3], [0.3, 0.7], [0.8, 1]])
    expect(beatsOf('कोई मुझ से बोला', at(['कोई', 0, 0.3], ['मुझसे', 0.3, 0.7], ['बोला', 0.8, 1]))).toEqual([[0, 0.3], [0.3, 0.7], [0.3, 0.7], [0.8, 1]])
  })
  it('keeps marks that stand alone, and never lets the light jump back', () => {
    expect(beatsOf('राजा - आ गया', at(['राजा', 0, 0.4], ['आ', 0.9, 1], ['गया', 0.2, 0.5]))).toEqual([[0, 0.4], null, [0.9, 1], null])
  })
  it('says nothing when there are no times', () => {
    expect(beatsOf('राजा आ गया', [])).toBeUndefined()
    expect(beatsOf('राजा आ गया', at(['बिल्ली', 0, 1]))).toBeUndefined()
  })
})
