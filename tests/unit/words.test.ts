import { describe, expect, it } from 'vitest'
import { agreement, compareWords, isLaughter, sameWord, toWords } from '../../shared/words.ts'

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
    expect(sameWord(toWords(a)[0]!, toWords(b)[0]!)).toBe(false)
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
