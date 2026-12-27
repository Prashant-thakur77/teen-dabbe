import { langOf } from './languages.ts'
import type { Lang } from './types.ts'

const set = (words: string): Set<string> => new Set(words.normalize('NFC').split(' '))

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
  // "In the king's hat in the hat": now and then the model says two words twice.
  if (/(?<!\S)(\S+ \S+) \1(?!\S)/u.test(q)) return null
  return langOf(q, lang) === lang ? q : null
}

/** A question as it was shown, without the small sound in front. */
export const withoutHmm = (line: string, lang: Lang): string => (line.startsWith(HMM[lang]) ? line.slice(HMM[lang].length) : line).trim()

/** I, my and we. A listener who says "my cat" speaks as if she were the child. */
export const ME: Record<Lang, Set<string>> = {
  'en-IN': set('i me my mine we us our ours'), 'hi-IN': set('मैं मैंने मुझे मुझको मुझसे मेरा मेरी मेरे हम हमने हमें हमारा हमारी हमारे'), 'mr-IN': set('मी मला माझा माझी माझे माझं माझ्या आम्ही आमचा आमची आमचं'),
  'bn-IN': set('আমি আমার আমাকে আমরা আমাদের'), 'gu-IN': set('હું મેં મને મારો મારી મારું મારા અમે અમારો અમારી અમારું'), 'pa-IN': set('ਮੈਂ ਮੈਨੂੰ ਮੇਰਾ ਮੇਰੀ ਮੇਰੇ ਅਸੀਂ ਸਾਡਾ ਸਾਡੀ ਸਾਡੇ'), 'od-IN': set('ମୁଁ ମୋ ମୋର ମୋତେ ଆମେ ଆମର'),
  'ta-IN': set('நான் என் என்னை எனக்கு என்னோட என்னுடைய எனது நாங்கள் நாம் எங்கள் நம்ம'), 'te-IN': set('నేను నా నాకు నన్ను నాది మేము మా మన'), 'kn-IN': set('ನಾನು ನನ್ನ ನನಗೆ ನಂಗೆ ನನ್ನನ್ನು ನಾವು ನಮ್ಮ'), 'ml-IN': set('ഞാൻ എന്റെ എനിക്ക് എന്നെ ഞങ്ങൾ ഞങ്ങളുടെ നമ്മുടെ'),
}
const ALL_ME = new Set(Object.values(ME).flatMap((words) => [...words]))
const wordsOf = (q: string): string[] => q.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}\p{N}\u200c\u200d]+/u).filter(Boolean)
export const speaksAsHer = (question: string): boolean => wordsOf(question).some((w) => ALL_ME.has(w))

/** The same question again: one word more or less, or one other word among four or more. */
export function sameAgain(question: string, earlier: string[]): boolean {
  const now = wordsOf(question)
  return earlier.some((e) => {
    const then = wordsOf(e)
    const left = [...then]
    const fresh = now.filter((w) => { const at = left.indexOf(w); if (at >= 0) left.splice(at, 1); return at < 0 }).length
    return fresh + left.length <= 1 || (fresh === 1 && left.length === 1 && now.length >= 4)
  })
}

/** "Follow" and "following" begin alike. */
const stem = (w: string): string => [...w].slice(0, /[a-z]/.test(w) ? 4 : 3).join('')
/** She asked it herself. "Why is the moon following us?" needs no "Why does the moon follow you?" from a listener. */
export function asksHerOwn(question: string, line: string): boolean {
  if (!line.includes('?')) return false
  const hers = wordsOf(line).map(stem)
  const now = wordsOf(question).map(stem)
  const shared = now.filter((w) => { const at = hers.indexOf(w); if (at >= 0) hers.splice(at, 1); return at >= 0 }).length
  return shared / now.length > 0.6
}

/** The example in the instructions is about a goat, and the model now and then hands it back. If she has no goat, it is not about her story. */
const GOAT = /(?<!\p{L})(goat|बकरी|शेळी|બકરી|ਬੱਕਰੀ|ছাগল|ଛେଳି|ஆட்டுக்குட்டி|ஆட்டை|ஆடு(?![\p{L}\p{M}])|మేక|ಮೇಕೆ|ಆಡು(?!\p{L})|ആട്)/iu
export const asksOurExample = (question: string, story: string[]): boolean => GOAT.test(question) && !story.some((line) => GOAT.test(line))

/** The word for "or", where it can mean nothing else. */
const OR = new Set('या or नाकि নাকি অথবা কিংবা અથવા કે ಅಥವಾ അതോ അല്ലെങ്കിൽ അഥവാ किंवा କିମ୍ବା ਜਾਂ அல்லது లేదా లేక'.split(' '))
/** "Big or small?" gives her two answers to pick from. */
export const offersChoice = (question: string): boolean => question.toLowerCase().replace(/[?,]/g, ' ').split(/\s+/).some((w) => OR.has(w))
