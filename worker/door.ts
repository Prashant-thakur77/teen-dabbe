import { cleanLine } from '../shared/line.ts'
import type { Lang, Sound, StoredBox, Trace } from '../shared/types.ts'
import { compareWords, hasLongNumber, toWords } from '../shared/words.ts'
import { en } from '../src/text/en.ts'
import { Say } from './errors.ts'
import { fitForChildren, tellsOfHarm } from './pehredaar.ts'
import { hear, type Transport } from './sarvam.ts'

/** The stage door. Every line, spoken or typed, passes here before a voice says it or a link carries it. */

/** A reason that helps somebody say it another way. What the rest was stopped for is not named to a child. */
const PRIVATE = new Set(['number', 'private', 'alone'])
const UNKIND = new Set(['cruel', 'hateful'])

/**
 * Stops a line that does not suit a small child's page. No answer from the guard is not a yes.
 * A child who tells of harm at home, or that she does not want to live, gets a kind answer. It is shown to nobody else, kept nowhere and counted nowhere.
 */
export async function mayGoOn(t: Transport, line: string, lang: Lang): Promise<Trace> {
  const harm = hasLongNumber(line) ? null : tellsOfHarm(t, line, lang).catch(() => null)
  const { fit, why, trace } = await fitForChildren(t, line, lang)
  if ((await harm)?.yes) throw new Say('tell_someone', en.tellSomeone)
  if (fit === null) throw new Say('voice_busy', 'Pehredaar is away. Try again in a minute.', true)
  if (!fit && why && PRIVATE.has(why)) throw new Say('too_private', 'This tells something private, like a number, an address or who is at home. Leave that out, and it can go on.')
  if (!fit && why && UNKIND.has(why)) throw new Say('unkind', 'This line would hurt somebody who hears it. Say it another way?')
  if (!fit) throw new Say('not_for_children', 'This line cannot go on this stage. Try another?')
  return trace
}

/** At least half of the written words have to be in the recording. A small child is often misheard, so not all of them. */
export const saysItsWords = (line: string, heard: string): boolean => {
  const { missing } = compareWords(line, heard)
  const words = toWords(line).length
  return words > 0 && (words - missing.length) * 2 >= words
}

/** A real recording is heard once more before it goes on a link. What was heard passes the same guard as a performed line, and so do the words written for it. */
export async function heardFirst(t: Transport, box: StoredBox & { own: Sound; line: string }): Promise<void> {
  const { text } = await hear(t, box.own, box.lang)
  if (!saysItsWords(box.line, text)) throw new Say('bad_input', `The recording in box ${box.n} says something else than the words under it. Record it again, or correct the words.`)
  const heard = cleanLine(text, box.lang).line
  await Promise.all([...new Set([box.line, heard])].filter(Boolean).map((line) => mayGoOn(t, line, box.lang)))
}
