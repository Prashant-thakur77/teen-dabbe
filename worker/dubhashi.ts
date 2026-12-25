import { cleanLine } from '../shared/line.ts'
import { CAST } from '../shared/cast.ts'
import type { Guard, Lang, Trace, VoiceId } from '../shared/types.ts'
import { compareTranslation } from './pehredaar.ts'
import { translate, type Transport } from './sarvam.ts'

/** Prism's own number, from 0 for no to 1 for yes. */
const score = (n: number | null): string => (n === null ? 'no answer' : n.toFixed(2))

/**
 * Dubhashi, the interpreter. Carries a line into another language and has the guard compare it.
 * Two tries with two translators. After that her own language stays.
 */
export async function dubhashiCarries(
  t: Transport,
  line: string,
  from: Lang,
  to: Lang,
  voice: VoiceId,
): Promise<{ line: string; guard: Guard; trace: Trace[] }> {
  const trace: Trace[] = []
  let last: Guard = { by: 'none', adds: null, loses: null, passed: false }
  for (const by of ['mayura', 'sarvam-translate'] as const) {
    try {
      const t0 = Date.now()
      const raw = await translate(t, by, line, from, to, CAST[voice].gender)
      const carried = cleanLine(raw, to)
      trace.push({
        who: 'Dubhashi',
        product: by === 'mayura' ? 'Mayura' : 'Sarvam Translate',
        did: 'carried the line across',
        ms: Date.now() - t0,
        result: carried.line || 'nothing usable',
      })
      if (!carried.line || carried.cut || carried.line === line) continue
      const t1 = Date.now()
      const answer = await compareTranslation(t, line, from, carried.line, to)
      last = { by, ...answer }
      trace.push({
        who: 'Pehredaar',
        product: 'Sarvam Prism',
        did: 'asked if it says more or less than she did',
        ms: Date.now() - t1,
        result: `${answer.passed ? 'the same' : 'in doubt'} (more ${score(answer.adds)}, less ${score(answer.loses)})`,
      })
      if (answer.passed) return { line: carried.line, guard: last, trace }
    } catch {
      trace.push({ who: 'Dubhashi', product: by === 'mayura' ? 'Mayura' : 'Sarvam Translate', did: 'tried', ms: 0, result: 'no answer' })
    }
  }
  return { line, guard: { ...last, by: 'none', passed: false }, trace }
}
