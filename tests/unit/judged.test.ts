import { describe, expect, it } from 'vitest'
import { asks } from '../../shared/asks.ts'
import { cleanLine, partsOf } from '../../shared/line.ts'
import { judgeListening } from '../../shared/sure.ts'
import type { Lang } from '../../shared/types.ts'
import { compareWords, hasLongNumber } from '../../shared/words.ts'

/** Lines that a careful reader tried on us and that once went wrong. */
describe('a number above ten', () => {
  it.each([
    ['हम 11 लोग हैं', 'हम अच्छे लोग हैं'], ['I have 12 cats', 'I have big cats'], ['मेरे 20 आम', 'मेरे मीठे आम'], ['मेरे 25 आम', 'मेरे बावन आम'],
    ['I have 25 cats', 'I have twenty six cats'], ['I have 25 cats', 'I have no big cats'], ['எனக்கு 12 மாம்பழம்', 'எனக்கு பெரிய மாம்பழம்'],
  ])('is not %s when %s was heard', (said, heard) => expect(compareWords(said, heard).clean).toBe(false))
  it('makes two hearings differ', () => expect(judgeListening({ text: 'हम 11 लोग हैं' }, { text: 'हम अच्छे लोग हैं' }, 'hi-IN', 2)).toMatchObject({ sure: false, why: 'two_answers' }))
})

describe('counting', () => {
  it.each(['एक दो तीन! एक दो तीन! एक दो तीन!', '2 4 6 8 10 12 14', '10 20 30 40 50', 'मेरे पास 1000000 आम हैं', 'one two one two one two one two'])('is a game in %s', (l) => expect(hasLongNumber(l)).toBe(false))
  it.each(['98 98 98 98 98', 'नौ आठ डबल सात छह पाँच चार तीन', '9811054321', '9876540000', 'अट्ठानवे ग्यारह पाँच चार तीन दो'])('is a phone number in %s', (l) => expect(hasLongNumber(l)).toBe(true))
})

describe('one word written two ways', () => {
  it.each([
    ["I'm here", 'I am here'], ["Don't go", 'Do not go'], ["I can't see", 'I cannot see'], ['Ok papa', 'Okay papa'], ['कौआ उड़ा', 'कौवा उड़ा'], ['वे आए हैं', 'वे आए है'], ['ନାହିଁ', 'ନାହି'],
    ['அந்தச் சிங்கம்', 'அந்த சிங்கம்'], ['வீட்டுக்குப் போனோம்', 'வீட்டுக்கு போனோம்'], ['அதைப் பார்', 'அதை பார்'], ['எனக்கு வேணும்', 'எனக்கு வேண்டும்'], ['அது தூங்குது', 'அது தூங்குகிறது'],
    ['நாங்க வந்தோம்', 'நாங்கள் வந்தோம்'], ['காலையில வா', 'காலையில் வா'], ['நேத்து வந்தான்', 'நேற்று வந்தான்'],
  ])('%s and %s', (said, heard) => expect(compareWords(said, heard)).toMatchObject({ clean: true, missing: [], added: [] }))
  it.each([['நான் போனேன்', 'நான் வந்தேன்'], ['எனக்கு வேண்டும்', 'எனக்கு வேண்டாம்'], ['I can go', "I can't go"], ['அண்ணா எங்கே', 'அம்மா எங்கே']])('but not %s and %s', (said, heard) => expect(compareWords(said, heard).clean).toBe(false))
  it('counts a typed laugh as laughed, and only when there was one', () => {
    expect(compareWords('हा हा हा, राजा गिर गया', 'हाहाहा राजा गिर गया', 'laugh')).toMatchObject({ clean: true, missing: [] })
    expect(compareWords('हा हा हा, राजा गिर गया', 'राजा गिर गया', 'laugh').missing).toHaveLength(3)
  })
})

describe('a line as families type it', () => {
  it('reads a bar as a full stop where a danda is used', () => {
    expect(cleanLine('राजा सो रहा है | उसका आम यहाँ है | चुप रहो सब', 'hi-IN').line).toBe('राजा सो रहा है। उसका आम यहाँ है। चुप रहो सब।')
    expect(partsOf(cleanLine('राजा सो रहा है | उसका आम यहाँ है', 'hi-IN').line)).toHaveLength(2)
    expect(cleanLine('| राजा आया ||', 'hi-IN').line).toBe('राजा आया।')
    expect(cleanLine('the king | is here', 'en-IN').line).toBe('the king is here.')
  })
  it('leaves nothing of an emoji behind, and keeps the joiners inside words', () => {
    expect(cleanLine('👨‍👩‍👧 हमारा घर 🇮🇳', 'hi-IN').line).toBe('हमारा घर।')
    expect(cleanLine('ക്‍ഷ', 'ml-IN').line).toContain('\u200d')
  })
  it('sends at most four requests for a line of many small sentences', () => {
    const line = 'Do not wake him! He is very big! He is very bad! He has our mango! We must run now! Take my hand! Do not cry now!'
    expect(partsOf(line).length).toBeLessThanOrEqual(4)
    expect(partsOf(line).join(' ')).toBe(line)
  })
})

describe('a question without its mark', () => {
  it.each<[string, Lang]>([['Can I have a mango', 'en-IN'], ['Is it raining', 'en-IN'], ['Do you know him', 'en-IN'], ['तुम्हें पता है राजा कहाँ है', 'hi-IN'], ['किसको पता है राजा कहाँ है', 'hi-IN'], ['அது எங்கே', 'ta-IN'], ['তুমি জানো সে কোথায়', 'bn-IN']])('is %s', (l, lang) => expect(asks(l, lang)).toBe(true))
  it.each<[string, Lang]>([
    ['मला माहित आहे तो कुठे आहे', 'mr-IN'], ['কোথায় আছে আমি জানি', 'bn-IN'], ['அது எங்கே இருக்குன்னு எனக்குத் தெரியும்', 'ta-IN'], ['कोई नहीं जानता राजा कहाँ है', 'hi-IN'], ['मुझे पता है वो कौन है', 'hi-IN'],
    ['Do the dishes', 'en-IN'], ['Have a mango', 'en-IN'], ['Will came home', 'en-IN'],
  ])('is not %s', (l, lang) => expect(asks(l, lang)).toBe(false))
})
