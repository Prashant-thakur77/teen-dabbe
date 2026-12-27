import type { Lang } from './types.ts'

/**
 * The questions a page can read out, for a child or a grandparent who cannot read them.
 * Keys of the page text. None of them has a name or a number in it, so each is one stored clip.
 * `tellSomeone` answers a child who tells that somebody hurts her.
 */
export const SAID = [
  'hello', 'tap', 'which', 'silent', 'guessedBefore', 'yourTurn', 'sent', 'whole',
  'draw', 'first', 'then', 'last', 'who', 'voice', 'what', 'whichFace', 'threeBoxes', 'tellSomeone',
] as const
export type SaidKey = (typeof SAID)[number]

/** `public/say/list.json`: the file for each question in each language. */
export type SaidList = { standin: boolean; files: Partial<Record<Lang, Partial<Record<SaidKey, string>>>> }

/** The file name carries a mark of the words, so a changed sentence shows up as a missing clip. */
export const saidName = (key: SaidKey, mark: string, ext: string): string => `${key}-${mark.slice(0, 8)}.${ext}`
