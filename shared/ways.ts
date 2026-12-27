import type { Face } from './types.ts'

/** What three boxes tell when only the voices change: one half-sentence for each box and feeling. */
const HIDES: Record<Face, string> = { angry: 'Somebody is tired of waiting', sad: 'Somebody was forgotten', laugh: 'Somebody found the best hiding place', whisper: 'Somebody is hiding' }
const EATS: Record<Face, string> = { angry: 'the food is getting cold', sad: 'it is the last meal here', laugh: 'there is a feast', whisper: 'nobody else may know about the food' }
const GOES: Record<Face, string> = { angry: 'and that is the end of the party.', sad: 'and nobody wants to leave.', laugh: 'and they sing all the way home.', whisper: 'and they creep out together.' }

/** The three lines stay the same. The story they tell does not. */
export const storyOf = ([a, b, c]: readonly [Face, Face, Face]): string => `${HIDES[a]}, ${EATS[b]}, ${GOES[c]}`
