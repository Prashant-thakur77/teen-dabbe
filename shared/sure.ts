import type { Lang, Pair } from './types.ts'
import { differences, toWords } from './words.ts'

export type Listen = { text: string; lang?: string | null; langProbability?: number | null }
export type Why = 'ok' | 'no_words' | 'two_answers' | 'other_language' | 'odd_speed'

export const SURE_RULE = { langProbability: 0.5, slowest: 0.4, fastest: 6 } as const

/**
 * Saaras gives no confidence for a word, so the clip is heard twice: once told the language, once not.
 * Only two answers with the same words count as sure. Spelling may differ. `apart` holds what else does.
 */
export function judgeListening(told: Listen, open: Listen, expected: Lang, seconds: number): { sure: boolean; why: Why; apart: Pair[] } {
  const words = toWords(told.text).length
  const no = (why: Why, apart: Pair[] = []) => ({ sure: false, why, apart })
  if (words === 0 && toWords(open.text).length === 0) return no('no_words')
  if (!!open.lang && open.lang !== expected && (open.langProbability ?? 1) >= SURE_RULE.langProbability) return no('other_language')
  const apart = differences(told.text, open.text)
  if (apart.length) return no('two_answers', apart)
  const speed = seconds > 0 ? words / seconds : 0
  if (speed < SURE_RULE.slowest || speed > SURE_RULE.fastest) return no('odd_speed')
  return { sure: true, why: 'ok', apart }
}
