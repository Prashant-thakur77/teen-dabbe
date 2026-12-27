import type { Lang } from '../../shared/types.ts'
import type { Part } from '../api.ts'
import type { Box } from './draft.ts'

/** One box on its way into his language. Without a face it is the words under a real recording. */
export type Going = { n: number; said: Part | Pick<Part, 'line' | 'lang'>; key: string; tape: boolean }
export function toCarry(b: Box, n: number, lang: Lang): Going | null {
  if (b.plays === 'performed' && b.take) {
    const { line, lang, face, voice, sig } = b.take
    return { n, said: { line, lang, face, voice }, key: sig, tape: false }
  }
  if (b.plays !== 'own' || !b.line) return null
  return { n, said: { line: b.line, lang: b.lang ?? lang }, key: `${b.lang ?? lang} ${b.line}`, tape: true }
}
