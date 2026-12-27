import { isLoan } from './loans.ts'
import { ME } from './question.ts'
import { HEARD_AS, lettersOf, soundOf, VOWELS } from './sounds.ts'
import type { Lang } from './types.ts'
import { asNumber, distance, matchWord, toWords } from './words.ts'

/** Tamil writes k and g with one letter, and Bengali and Odia b and v. Here nothing hangs on the difference. */
const ONE: Record<string, string> = { g: 'k', d: 't', b: 'p', v: 'p', c: 's', j: 's' }

/** The consonants of a word and its clear vowels. An "a" is left out: one script writes it and the next does not. */
function bones(word: string, tamil: boolean): { hard: string; soft: string } {
  const letters = lettersOf(word)
  const hard = letters.map((c) => (c === 'ह' ? 'h' : c === 'ं' ? '' : soundOf(HEARD_AS, c).replace('v', 'b')))
  return { hard: hard.map((c) => (tamil ? ONE[c] ?? c : c)).join(''), soft: letters.map((c) => soundOf(VOWELS, c)).join('') }
}

export type Copied = { hers: string; his: string }

/**
 * Words of the translation that sound like a word of hers. Some belong to both languages, "चीनी" and "চিনি", and some are
 * only hers in his letters, "मुर्गी" and "ಮುರ್ಗಿ". Which is which, the watchman is asked. A word that she says twice, as in
 * "ढम ढम", is mostly a sound, and a sound may cross as it is.
 */
export function soundsCopied(line: string, carried: string): Copied[] {
  const [hers, his] = [toWords(line), toWords(carried)]
  const tamil = /[\u0B80-\u0BFF]/.test(line + carried)
  const there = his.map((word) => ({ word, ...bones(word, tamil) }))
  const found = new Map<string, Copied>()
  for (const word of hers) {
    if ([...word].length < 3 || /^[a-z\p{N}]+$/u.test(word) || hers.filter((w) => w === word).length > 1) continue
    const { hard, soft } = bones(word, tamil)
    if (!hard) continue
    const same = there.find((w) => (hard.length < 2 ? !!soft && w.hard === hard && w.soft === soft : w.hard.startsWith(hard) && w.hard.length - hard.length <= 2 && w.soft.startsWith(soft)))
    if (same) found.set(same.word, { hers: word, his: same.word })
  }
  return [...found.values()]
}

/**
 * Her own line in his letters, with nothing carried over: "आम तो राजा की टोपी में है" as "ఆమ్ తో రాజా కీ టోపీ మే హై". Even the
 * small words are hers. Read back it comes out perfect, so somebody who cannot read his language would be taken in by it.
 */
export function onlyHerSounds(line: string, carried: string): boolean {
  const [hers, his] = [toWords(line), toWords(carried)]
  if (hers.some((w) => /^[a-z]/.test(w))) return false
  const tamil = /[\u0B80-\u0BFF]/.test(line + carried)
  const there = his.map((w) => bones(w, tamil))
  const kept = hers.filter((w) => { const b = bones(w, tamil); return there.some((h) => h.hard === b.hard && h.soft === b.soft) })
  return hers.length > 2 && kept.length >= hers.length - (hers.length > 4 ? 1 : 0) && Math.abs(hers.length - his.length) < 2
}

const SOUTH: Lang[] = ['ta-IN', 'te-IN', 'kn-IN', 'ml-IN']
/** Languages of one family share many words, so there a word that sounds alike proves nothing: "मेरा आम गया" is nearly the same in Punjabi. */
const farApart = (a: Lang, b: Lang) => a === 'en-IN' || b === 'en-IN' || SOUTH.includes(a) !== SOUTH.includes(b)

/** The share of a line from which it is no translation any more. Set on the marked translations in docs/evidence/carry*.json: the copies among them had 0.70 and more, and a right one, full of English words, 0.57 at most. */
const MOST = 0.62

/** Nearly the same sounds, one letter in three being off: "ಛೊಲಟೆಟ್" was once "चॉकलेट". */
function soundsLike(hers: string, his: string, tamil: boolean): boolean {
  if (/^[a-z]+$/.test(hers) !== /^[a-z]+$/.test(his)) return matchWord(hers, his) !== null
  const [a, b] = [bones(hers, tamil), bones(his, tamil)].map(({ hard, soft }) => [...(hard || soft)])
  return distance(a!, b!) <= Math.floor(Math.max(a!.length, b!.length) / 3)
}

/** How much of the translation is her own words in his letters, in her order. Numbers, words from English and what she says twice may cross as they are and do not count. */
export function shareCopied(line: string, carried: string): number {
  const [hers, his] = [line, carried].map((l) => toWords(l).filter((w, _, all) => asNumber(w) === undefined && !isLoan(w) && all.filter((x) => x === w).length === 1))
  const tamil = /[\u0B80-\u0BFF]/.test(line + carried)
  // Two words may well be a name and a cry.
  if (hers!.length < 3) return 0
  let row = new Array<number>(his!.length + 1).fill(0)
  for (const mine of hers!) {
    const next = [0]
    for (const [j, theirs] of his!.entries()) next.push(Math.max(next[j]!, row[j + 1]!, row[j]! + (soundsLike(mine, theirs, tamil) ? 1 : 0)))
    row = next
  }
  return row.at(-1)! / Math.max(hers!.length, his!.length)
}

/** "मला" is "to me" in Marathi and nothing in Kannada or Bengali. Where a translator has only copied it, he does not learn whose story it is. */
function copiesMe(line: string, carried: string, from: Lang, to: Lang): boolean {
  const tamil = /[\u0B80-\u0BFF]/.test(line + carried)
  const his = toWords(carried)
  if (his.some((w) => ME[to].has(w))) return false
  const same = (a: string, b: string) => { const [x, y] = [bones(a, tamil), bones(b, tamil)]; return !!x.hard && x.hard === y.hard && x.soft === y.soft }
  return toWords(line).some((w) => ME[from].has(w) && his.some((h) => same(w, h) && ![...ME[to]].some((mine) => same(mine, h))))
}

/** Is this no translation, but mostly her own line in his letters, whole or garbled? */
export const mostlyHers = (line: string, carried: string, from: Lang, to: Lang): boolean => (farApart(from, to) && shareCopied(line, carried) >= MOST) || copiesMe(line, carried, from, to)
