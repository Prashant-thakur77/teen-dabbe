import type { Lang } from './types.ts'

export type Language = {
  /** Name in its own script. */
  own: string
  english: string
  /** Set only after a native speaker has read the page and heard the voice. */
  checkedOn: string | null
}

export const LANGUAGES: Record<Lang, Language> = {
  'hi-IN': { own: 'हिन्दी', english: 'Hindi', checkedOn: null },
  'en-IN': { own: 'English', english: 'English', checkedOn: null },
  'bn-IN': { own: 'বাংলা', english: 'Bengali', checkedOn: null },
  'gu-IN': { own: 'ગુજરાતી', english: 'Gujarati', checkedOn: null },
  'kn-IN': { own: 'ಕನ್ನಡ', english: 'Kannada', checkedOn: null },
  'ml-IN': { own: 'മലയാളം', english: 'Malayalam', checkedOn: null },
  'mr-IN': { own: 'मराठी', english: 'Marathi', checkedOn: null },
  'od-IN': { own: 'ଓଡ଼ିଆ', english: 'Odia', checkedOn: null },
  'pa-IN': { own: 'ਪੰਜਾਬੀ', english: 'Punjabi', checkedOn: null },
  'ta-IN': { own: 'தமிழ்', english: 'Tamil', checkedOn: null },
  'te-IN': { own: 'తెలుగు', english: 'Telugu', checkedOn: null },
}

/** Sarvam writes Odia as `od`. Browsers and screen readers know it as `or`. */
export const webLang = (l: Lang): string => (l === 'od-IN' ? 'or-IN' : l)

const LETTERS: [RegExp, Lang][] = [
  [/\p{Script=Devanagari}/gu, 'hi-IN'], [/\p{Script=Bengali}/gu, 'bn-IN'], [/\p{Script=Gujarati}/gu, 'gu-IN'], [/\p{Script=Kannada}/gu, 'kn-IN'],
  [/\p{Script=Malayalam}/gu, 'ml-IN'], [/\p{Script=Oriya}/gu, 'od-IN'], [/\p{Script=Gurmukhi}/gu, 'pa-IN'], [/\p{Script=Tamil}/gu, 'ta-IN'], [/\p{Script=Telugu}/gu, 'te-IN'],
]

/**
 * Can somebody who reads only this language read every letter? "cow" in the middle of a Tamil line is not for him, and neither is
 * a Punjabi word that starts in Hindi letters. English words may stay where she used some herself.
 */
export const inHisLetters = (line: string, hers: string, to: Lang): boolean =>
  LETTERS.every(([letters, lang]) => lang === to || (lang === 'hi-IN' && to === 'mr-IN') || !line.match(letters)) &&
  (to === 'en-IN' || !/\p{Script=Latin}/u.test(line) || /\p{Script=Latin}/u.test(hers))

/** Where the letters of each language begin. The nine lists are in the same order, so a sound has the same place in each. */
const BEGINS: Partial<Record<Lang, number>> = {
  'hi-IN': 0x900, 'mr-IN': 0x900, 'bn-IN': 0x980, 'pa-IN': 0xa00, 'gu-IN': 0xa80, 'od-IN': 0xb00, 'ta-IN': 0xb80, 'te-IN': 0xc00, 'kn-IN': 0xc80, 'ml-IN': 0xd00,
}
/** Bengali letters inside an Odia word are a slip of the pen: they become the Odia letters for those sounds. A whole word in other letters stays as it is. */
export const oneScript = (line: string, to: Lang): string => {
  const from = BEGINS[to]
  if (from === undefined) return line
  const own = (c: string) => c.codePointAt(0)! >= from && c.codePointAt(0)! < from + 0x80
  return line.replace(/[\p{L}\p{M}\u200C\u200D]+/gu, (word) => {
    const strays = [...word].filter((c) => /[\u0900-\u0D7F]/.test(c) && !own(c))
    if (strays.length === 0 || ![...word].some(own)) return word
    return [...word].map((c) => {
      if (!strays.includes(c)) return c
      const same = String.fromCodePoint(from + (c.codePointAt(0)! % 0x80))
      return /[\p{L}\p{M}]/u.test(same) ? same : c
    }).join('')
  })
}

/**
 * The language a line is in. Its letters win over the picked language, so a Hindi line is never
 * spoken as Tamil. Latin letters may stand for any of them, and then the picked one holds.
 */
export function langOf(line: string, picked: Lang): Lang {
  const [most] = LETTERS.map(([script, lang]) => ({ lang, n: line.match(script)?.length ?? 0 })).sort((a, b) => b.n - a.n)
  const latin = line.match(/\p{Script=Latin}/gu)?.length ?? 0
  if (!most || most.n === 0 || (picked === 'en-IN' && latin > most.n)) return picked
  // Marathi is written with the letters of Hindi.
  return most.lang === 'hi-IN' && picked === 'mr-IN' ? picked : most.lang
}

/** The line stands in English letters only, though another language is meant. The voice reads its own letters far better. */
export const inEnglishLetters = (line: string, lang: Lang): boolean => lang !== 'en-IN' && /[a-z]{2}/i.test(line) && !/[\u0900-\u0D7F]/.test(line)
