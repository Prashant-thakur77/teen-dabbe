import type { Lang } from './types.ts'

/** "३" is "3", in the digits of every language here. */
export const inDigits = (n: string): string => [...n].map((c) => (/[0-9]/.test(c) ? c : String((c.codePointAt(0)! - 0x66) % 0x80))).join('')

/** What stands between the two ends of "10 to 12". Gujarati, Kannada and Odia hang it on the first number. */
const TO: Record<Lang, string> = {
  'hi-IN': ' से', 'en-IN': ' to', 'bn-IN': ' থেকে', 'gu-IN': 'થી', 'kn-IN': 'ರಿಂದ', 'ml-IN': ' മുതൽ', 'mr-IN': ' ते', 'od-IN': 'ରୁ', 'pa-IN': ' ਤੋਂ', 'ta-IN': ' முதல்', 'te-IN': ' నుండి',
}

const RANGE = /(?<![\p{L}\p{M}\p{N}]|\p{N}[.,:/\-–—]\s?)(\p{Nd}{1,4})\s?[-–—]\s?(\p{Nd}{1,4})(?!\p{N}|\s?[.,:/\-–—]\s?\p{N})/gu

/**
 * "10-12 friends" becomes "10 to 12 friends". With the dash, the voice says "one zero one two": docs/EVAL.md, part 2.
 * "2-3" stays, because "two three laddoos" is how people say it. So do scores, dates and phone numbers.
 */
export const rangesInWords = (line: string, lang: Lang): string =>
  line.replace(RANGE, (as, from: string, to: string) => (to.length > 1 && Number(inDigits(from)) < Number(inDigits(to)) ? `${from}${TO[lang]} ${to}` : as))
