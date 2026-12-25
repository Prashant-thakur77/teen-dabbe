import type { Lang } from './types.ts'
import { agreement, toWords } from './words.ts'

export type Listen = { text: string; lang?: string | null; langProbability?: number | null }
export type Why = 'ok' | 'no_words' | 'two_answers' | 'other_language' | 'odd_speed'

export const SURE_RULE = { agree: 0.8, langProbability: 0.5, slowest: 0.4, fastest: 6 } as const

/**
 * Saaras gives no confidence for a word, so the clip is heard twice: once told the language,
 * once not. Two matching answers count as sure.
 */
export function judgeListening(told: Listen, open: Listen, expected: Lang, seconds: number): { sure: boolean; why: Why } {
  const words = toWords(told.text).length
  if (words === 0 && toWords(open.text).length === 0) return { sure: false, why: 'no_words' }
  const otherLanguage =
    !!open.lang && open.lang !== expected && (open.langProbability ?? 1) >= SURE_RULE.langProbability
  if (otherLanguage) return { sure: false, why: 'other_language' }
  if (agreement(told.text, open.text) < SURE_RULE.agree) return { sure: false, why: 'two_answers' }
  const speed = seconds > 0 ? words / seconds : 0
  if (speed < SURE_RULE.slowest || speed > SURE_RULE.fastest) return { sure: false, why: 'odd_speed' }
  return { sure: true, why: 'ok' }
}
