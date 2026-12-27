/** Letters brought down to sounds, so that one rule covers all the Indian scripts. */

/** First code point of each Indic block that runs parallel to Devanagari. */
const BLOCKS = [0x0980, 0x0a00, 0x0a80, 0x0b00, 0x0b80, 0x0c00, 0x0c80, 0x0d00]

/** Letters of any Indic script moved onto Devanagari. */
export function toDevanagari(word: string): string {
  return [...word]
    .map((ch) => {
      const cp = ch.codePointAt(0)!
      const block = BLOCKS.find((b) => cp >= b && cp < b + 0x80)
      return block === undefined ? ch : String.fromCodePoint(cp - block + 0x0900)
    })
    .join('')
}

/** English letters and Indian ones, brought down to the same few sounds. */
export const HEARD_AS: [RegExp, string][] = [
  [/[कख\u097F]/u, 'k'], [/[गघ]/u, 'g'], [/[चछ]/u, 'c'], [/[जझ]/u, 'j'], [/[शषस]/u, 's'], [/[टठतथ\u094E]/u, 't'], [/[डढदध]/u, 'd'], [/[पफ]/u, 'p'], [/[बभ]/u, 'b'], [/व/u, 'v'],
  [/म/u, 'm'], [/[नणङञऩ\u0902\u097A\u097B]/u, 'n'], [/[लळऴ\u097D\u097E]/u, 'l'], [/[रऱऋ\u0943\u097C]/u, 'r'],
]
/** The clear vowels. An "a" is left out: one script writes it and the next does not. */
export const VOWELS: [RegExp, string][] = [[/[इईिीएऐेैऎॆॅऍ]/u, 'i'], [/[उऊुूओऔोौऒॊ]/u, 'u']]
export const soundOf = (rules: [RegExp, string][], c: string): string => rules.find(([r]) => r.test(c))?.[1] ?? ''

type Swaps = [RegExp, string][]
export const swap = (word: string, rules: Swaps): string => rules.reduce((w, [from, to]) => w.replace(from, to), word)
/** Some scripts write one letter for two sounds: a Tamil "ப" is the p in "paper" and the b in "bus", a Bengali "ভ" is b and v. */
const ONE_LETTER: [RegExp, Swaps][] = [
  [/[\u0B80-\u0BFF]/, [[/g/g, 'k'], [/d/g, 't'], [/b/g, 'p'], [/[cj]/g, 's']]],
  [/[\u0980-\u09FF\u0B00-\u0B7F]/, [[/v/g, 'b']]],
]
export const mergedIn = (word: string): Swaps => ONE_LETTER.find(([script]) => script.test(word))?.[1] ?? []
/** Before a lip sound the dot of an Indian script is an m: "नंबर". */
export const lips = (w: string): string => w.replace(/n(?=[pb])/g, 'm')

/** Letters of a word on Devanagari, a doubled one written once. A doubled "റ്റ" of Malayalam is a t. */
export const lettersOf = (word: string): string[] => [...toDevanagari(word).replace(/ऱ्ऱ/gu, 'ट').replace(/(.)्\1/gu, '$1')]
/** The consonants of a word in an Indian script. */
export const consonants = (word: string): string =>
  swap(lips(lettersOf(word).map((c, i) => (c === 'ह' && i === 0 ? 'h' : soundOf(HEARD_AS, c))).join('')), mergedIn(word))
