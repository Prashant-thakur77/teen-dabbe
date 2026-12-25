import { langOf } from './languages.ts'
import type { Lang } from './types.ts'

/** The small sound a listener makes to keep a story going. Code adds it, so it is never made up. */
export const HMM: Record<Lang, string> = {
  'hi-IN': 'हूँ!', 'en-IN': 'Hmm!', 'bn-IN': 'হুঁ!', 'gu-IN': 'હં!', 'kn-IN': 'ಹೂಂ!', 'ml-IN': 'ഉം!', 'mr-IN': 'हं!', 'od-IN': 'ହୁଁ!', 'pa-IN': 'ਹੂੰ!', 'ta-IN': 'ம்ம்!', 'te-IN': 'ఊఁ!',
}
const MOST_WORDS = 14
const MOST_LETTERS = 110

/** What a model wrote, if it is one plain question in this language. Anything else is nothing. */
export function oneQuestion(raw: string, lang: Lang): string | null {
  const q = raw.normalize('NFC').replace(/\s+/g, ' ').replace(/^["'“‘ ]+|["'”’ ]+$/gu, '')
  if (!/^[^?]+\?$/u.test(q)) return null
  // A second sentence is where telling begins.
  if (/[.!।॥…:;]/u.test(q) || /[<>[\]{}*_#`|\\]/.test(q)) return null
  const words = q.split(' ').length
  if (words < 2 || words > MOST_WORDS || [...q].length > MOST_LETTERS) return null
  if (lang !== 'en-IN' && /\p{Script=Latin}/u.test(q)) return null
  return langOf(q, lang) === lang ? q : null
}
