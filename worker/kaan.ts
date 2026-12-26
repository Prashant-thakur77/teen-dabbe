import { cleanLine } from '../shared/line.ts'
import { judgeListening, type Why } from '../shared/sure.ts'
import type { Lang, Pair, Sound, Trace } from '../shared/types.ts'
import { toWords } from '../shared/words.ts'
import { isEmpty } from './quiet.ts'
import { hear, type Recording, type Transport } from './sarvam.ts'

export type Hearing = { line: string; cut: boolean; sure: boolean; why: Why; apart: Pair[]; langHeard: string | null; trace: Trace[] }

/** Kaan, the ears. Hears her line twice and says whether the two agree. Keeps nothing. */
export async function kaanListens(t: Transport, sound: Sound | Recording, lang: Lang, seconds: number): Promise<Hearing> {
  const start = Date.now()
  if (isEmpty('bytes' in sound ? sound.bytes : Uint8Array.from(atob(sound.b64), (c) => c.charCodeAt(0)))) {
    return { line: '', cut: false, sure: false, why: 'no_words', apart: [], langHeard: null, trace: [{ who: 'Kaan', product: 'our own code', did: 'measured how loud it is', ms: Date.now() - start, result: 'nobody spoke' }] }
  }
  const [told, open] = await Promise.all([hear(t, sound, lang), hear(t, sound, 'unknown')])
  const { sure, why, apart } = judgeListening(told, open, lang, seconds)
  const { line, cut } = cleanLine(told.text, lang)
  const count = toWords(told.text).length
  return {
    line,
    cut,
    sure: sure && line !== '',
    why: line === '' ? 'no_words' : why,
    apart,
    langHeard: open.lang,
    trace: [
      {
        who: 'Kaan',
        product: 'Saaras v4',
        did: 'heard the line twice',
        ms: Date.now() - start,
        result: sure ? `${count} words, both times the same` : `not sure: ${told.text || 'nothing'} / ${open.text || 'nothing'}`,
      },
    ],
  }
}
