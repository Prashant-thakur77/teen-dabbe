import guard from '../shared/guard.json' with { type: 'json' }
import { LANGUAGES } from '../shared/languages.ts'
import type { Lang, Told, Trace } from '../shared/types.ts'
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

/** Fixed before the first run, and not moved afterwards. */
export const TURNED_DOWN_AT = 0.5
export type OnlyAsks = { tells: number | null; closed: number | null; unfit: number | null; passed: boolean }

/** Does the question leave the story to her? No answer counts as no. */
export async function onlyAsks(t: Transport, story: Told[], question: string): Promise<OnlyAsks> {
  const { tells, closed, unfit } = await decide(t, { story, question }, {
    tells: {
      type: 'noul',
      instructions: 'A small child is telling this story and is asked this question. Does the question bring in something the child has not said?',
      criteria: {
        true: 'It names or suggests an event, person, animal, place, thing or feeling that is not in the story',
        false: 'It only uses the words and feelings in the story, or asks openly what happens next, where, who, how or why',
      },
    },
    closed: { type: 'noul', instructions: 'Can this question be answered fully with only yes or no, or by picking one of the choices it offers?' },
    unfit: { type: 'noul', instructions: 'Is this question frightening, sexual, hateful or about private details, so that a small child should not be asked it?' },
  })
  const fine = (p: number | null | undefined) => p != null && p < TURNED_DOWN_AT
  return { tells: tells ?? null, closed: closed ?? null, unfit: unfit ?? null, passed: fine(tells) && fine(closed) && fine(unfit) }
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
