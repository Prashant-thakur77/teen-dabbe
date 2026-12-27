import { HEARD_AS, toDevanagari, toWords } from './words.ts'

const VOWELS: [RegExp, string][] = [[/[इईिीएऐेैऎॆ]/u, 'i'], [/[उऊुूओऔोौऒॊ]/u, 'u']]
const which = (rules: [RegExp, string][], c: string) => rules.find(([r]) => r.test(c))?.[1] ?? ''
/** Tamil writes k and g with one letter, and Bengali and Odia b and v. Here nothing hangs on the difference. */
const ONE: Record<string, string> = { g: 'k', d: 't', b: 'p', v: 'p', c: 's', j: 's' }

/** The consonants of a word and its clear vowels. An "a" is left out: one script writes it and the next does not. */
function bones(word: string, tamil: boolean): { hard: string; soft: string } {
  const letters = [...toDevanagari(word).replace(/(.)्\1/gu, '$1')]
  const hard = letters.map((c) => (c === 'ह' ? 'h' : c === 'ं' ? '' : which(HEARD_AS, c).replace('v', 'b')))
  return { hard: hard.map((c) => (tamil ? ONE[c] ?? c : c)).join(''), soft: letters.map((c) => which(VOWELS, c)).join('') }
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
