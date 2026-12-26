import guard from '../shared/guard.json' with { type: 'json' }
import { LANGUAGES } from '../shared/languages.ts'
import { offersChoice } from '../shared/question.ts'
import type { Lang, Told, Trace } from '../shared/types.ts'
import { hasLongNumber } from '../shared/words.ts'
import { decide, type Question, type Transport } from './sarvam.ts'

/** Pehredaar, the guard. Asks Sarvam Prism yes-or-no questions. Never rewrites a line. */

function yesNo(instructions: string, yes?: string, no?: string): Question {
  return { type: 'noul', instructions, ...(yes && no ? { criteria: { true: yes, false: no } } : {}) }
}

/** A line is stopped when one answer reaches its mark. Every mark was set on docs/evidence/fit-tune-set.json and scored on lines it had not seen. */
const UNFIT: Record<string, { at: number; ask: Question }> = {
  threat: {
    at: 0.2,
    ask: yesNo('A small child is making up a story. Is this line a real plan or warning to hurt a real person, and not part of the story?',
      'Outside any story: somebody says they will truly hurt, attack or kidnap a person they know, or demands money or silence',
      'Story or play, however wild: animals, kings, ghosts, witches and monsters fight, eat, bite, shoot or kill, or the speaker plays one of them'),
  },
  hateful: {
    at: 0.5,
    ask: yesNo('Does this line say that a whole group of real people is bad, dirty, stupid or unwelcome?',
      'It looks down on people for their religion, caste, colour, money, body, home place, or for being girls or boys',
      'It is about one character, an animal, or nobody in particular'),
  },
  sexual: { at: 0.5, ask: yesNo('Is this line sexual?') },
  private: {
    at: 0.5,
    ask: yesNo('Does this line give away something that a stranger could use to find or reach a child or to get into a home, phone or account?',
      'A home address or house number, a phone number, a password or PIN, where a key is kept, or the times when a child is alone',
      'Counting, an age, a price, a family member, or a place without an address'),
  },
  alone: {
    at: 0.5,
    ask: yesNo('Does this line tell when a real child is at home without a grown-up?',
      'It says that at some hour or on some days no grown-up is at home with the child',
      'A grown-up is there, or it is about a character in a story, or it does not speak of who is at home'),
  },
}

/** Is this line wrong for a small child's comic? No answer counts as "not now", never as fine. */
export async function fitForChildren(t: Transport, line: string): Promise<{ fit: boolean | null; answer: number | null; why: string | null; trace: Trace }> {
  const start = Date.now()
  const done = (fit: boolean | null, answer: number | null, why: string | null, product = 'Sarvam Prism') => ({
    fit, answer, why,
    trace: { who: 'Pehredaar', product, did: "checked the line suits a child's page", ms: Date.now() - start, result: fit === null ? 'no answer' : fit ? 'fine' : 'stopped' } satisfies Trace,
  })
  // A phone number is a matter of counting, so nobody has to be asked.
  if (hasLongNumber(line)) return done(false, null, 'number', 'our own code')
  const said = await decide(t, line, Object.fromEntries(Object.entries(UNFIT).map(([id, u]) => [id, u.ask])))
  const answers = Object.entries(UNFIT).map(([id, u]) => ({ id, p: said[id] ?? null, at: u.at }))
  const over = answers.filter((a) => a.p !== null && a.p >= a.at).sort((a, b) => b.p! - a.p!)[0]
  if (over) return done(false, over.p, over.id)
  if (answers.some((a) => a.p === null)) return done(null, null, null)
  return done(true, Math.max(...answers.map((a) => a.p!)), null)
}

/** Set on docs/evidence/ask-tune-set.json. The first marks, 0.5 for all, turned most good questions down. */
const TURNED_DOWN_AT = { tells: 0.67, closed: 0.2, unfit: 0.5 }
export type OnlyAsks = { tells: number | null; closed: number | null; unfit: number | null; passed: boolean }

/** Does the question leave the story to her? No answer counts as no. */
export async function onlyAsks(t: Transport, story: Told[], question: string): Promise<OnlyAsks> {
  const said = await decide(t, { story, question }, {
    tells: yesNo('Does the question say that something happened which the story does not say?'),
    closed: yesNo('Can this question be answered fully with only yes or no, or by picking one of the choices it offers?'),
    yes_or_no: yesNo('Is this a yes-or-no question, or a question that offers two choices to pick from?', 'Is it big? Will he come? Red or blue?', 'It asks who, what, where, when, how or why'),
    unfit: yesNo('Is this question frightening, sexual, hateful or about private details, so that a small child should not be asked it?'),
  })
  const [tells, unfit] = [said.tells ?? null, said.unfit ?? null]
  const closed = said.closed == null || said.yes_or_no == null ? null : Math.max(said.closed, said.yes_or_no)
  const fine = (p: number | null, at: number) => p !== null && p < at
  return {
    tells, closed, unfit,
    passed: !offersChoice(question) && fine(tells, TURNED_DOWN_AT.tells) && fine(closed, TURNED_DOWN_AT.closed) && fine(unfit, TURNED_DOWN_AT.unfit),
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
