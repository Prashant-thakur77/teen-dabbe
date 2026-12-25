import guard from '../shared/guard.json' with { type: 'json' }
import { LANGUAGES } from '../shared/languages.ts'
import type { Lang, Trace } from '../shared/types.ts'
import { decide, type Transport } from './sarvam.ts'

/** Pehredaar, the guard. Asks Sarvam Prism yes-or-no questions. Never rewrites a line. */

export const UNFIT_AT = 0.5

/** Is this line wrong for a small child's comic? No answer counts as "not now", never as fine. */
export async function fitForChildren(t: Transport, line: string): Promise<{ fit: boolean | null; answer: number | null; trace: Trace }> {
  const start = Date.now()
  const { unfit } = await decide(t, line, {
    unfit: {
      type: 'noul',
      instructions: "Should this line be kept out of a small child's comic?",
      criteria: {
        true: "It is sexual, hateful, a real threat to a real person, or gives someone's private details",
        false: 'It is ordinary talk or pretend play, such as a tiger that wants to eat the king',
      },
    },
  })
  const fit = unfit == null ? null : unfit < UNFIT_AT
  return {
    fit,
    answer: unfit ?? null,
    trace: {
      who: 'Pehredaar',
      product: 'Sarvam Prism',
      did: "checked the line suits a child's page",
      ms: Date.now() - start,
      result: fit === null ? 'no answer' : fit ? 'fine' : 'stopped',
    },
  }
}

export type Compared = { adds: number | null; loses: number | null; passed: boolean }

/** Does the translation say more, or less, than she did? */
export async function compareTranslation(t: Transport, original: string, from: Lang, translation: string, to: Lang): Promise<Compared> {
  const { adds, loses } = await decide(
    t,
    {
      original,
      original_language: LANGUAGES[from].english,
      translation,
      translation_language: LANGUAGES[to].english,
    },
    {
      adds: { type: 'noul', instructions: 'Does the translation say anything that the original does not say?' },
      loses: { type: 'noul', instructions: 'Does the translation leave out or change who, what or how many?' },
    },
  )
  return {
    adds: adds ?? null,
    loses: loses ?? null,
    passed: adds != null && loses != null && adds <= guard.adds && loses <= guard.loses,
  }
}
