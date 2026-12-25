import type { Beat, Face, WordCheck } from './types.ts'

/** First code point of each Indic block that runs parallel to Devanagari. */
const BLOCKS = [0x0980, 0x0a00, 0x0a80, 0x0b00, 0x0b80, 0x0c00, 0x0c80, 0x0d00]
const NUKTA = /[\u093C\u09BC\u0A3C\u0ABC\u0B3C]/g

/** Same word, different spelling habits: these differences are not mistakes. */
function normalise(word: string): string {
  return word
    .normalize('NFC')
    .toLowerCase()
    .replace(NUKTA, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u0901/g, '\u0902')
    .replace(/\u0981/g, '\u0982')
    .replace(/\u0A70/g, '\u0A02')
    .replace(/\u0A81/g, '\u0A82')
    .replace(/\u0B01/g, '\u0B02')
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')
}

/** Splits a text into comparable words. Notes in brackets, such as "(laughs)", are not words. */
export function toWords(text: string): string[] {
  return text
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .split(/[\s\-–—,.!?;:।॥|/]+/u)
    .map(normalise)
    .filter(Boolean)
}

function distance(a: string[], b: string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]!
}

/** Nought to ten in all eleven languages. The ear writes "तीन" where she may have typed "3". */
const COUNT = [
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस', 'शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा', 'zero one two three four five six seven eight nine ten',
  'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ', 'શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ', 'ਸਿਫ਼ਰ ਇੱਕ ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ ਛੇ ਸੱਤ ਅੱਠ ਨੌਂ ਦਸ',
  'ଶୂନ ଏକ ଦୁଇ ତିନି ଚାରି ପାଞ୍ଚ ଛଅ ସାତ ଆଠ ନଅ ଦଶ', 'பூஜ்ஜியம் ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து',
  'సున్నా ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది', 'ಸೊನ್ನೆ ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು',
  'പൂജ്യം ഒന്ന് രണ്ട് മൂന്ന് നാല് അഞ്ച് ആറ് ഏഴ് എട്ട് ഒമ്പത് പത്ത്', 'सिफ़र एक दो तीन चार पाँच छः सात आठ नौ दस', 'शून्य एक दो तीन चार पाँच छे सात आठ नौ दस',
]
const NUMBERS = new Map(COUNT.flatMap((row) => row.split(' ').map((w, n) => [normalise(w), String(n)] as const)))
const isNumber = (w: string): boolean => /^\p{N}+$/u.test(w)
/** "३" and "तीन" both become "3". */
const asNumber = (w: string): string | undefined =>
  NUMBERS.get(w) ?? (isNumber(w) ? [...w].map((c) => (/[0-9]/.test(c) ? c : String((c.codePointAt(0)! - 0x66) % 0x80))).join('') : undefined)

/** `same` means the same word, however it is spelt. `near` is a word that a person should look at. */
type Match = 'same' | 'near' | null

/** "can't" is one letter away from "can", and says the opposite. */
const NOT = /^(ca|wo|do|does|did|is|are|was|were|has|have|had|must|need|(w|c|sh)ould)nt$/

/** One letter in three may differ. Short words must also start with the same letter. */
export function matchWord(a: string, b: string): Match {
  if (a === b) return 'same'
  const [n, m] = [asNumber(a), asNumber(b)]
  if (n !== undefined && m !== undefined) return n === m ? 'same' : null
  if (NOT.test(a) !== NOT.test(b)) return null
  if (/^[a-z]+$/.test(a) !== /^[a-z]+$/.test(b) && !isNumber(a) && !isNumber(b)) return sounds(a) === sounds(b) && sounds(a) !== '' ? 'near' : null
  const x = [...a]
  const y = [...b]
  const longer = Math.max(x.length, y.length)
  if (longer < 3) return null
  if (longer <= 4 && x[0] !== y[0]) return null
  return distance(x, y) <= Math.floor(longer / 3) ? 'near' : null
}

/** "मुझसे" against "मुझ से". Both parts have to be there: if the longer word fits one part as well, the other part was lost. */
function matchJoined(whole: string, first: string, second: string): Match {
  const x = [...whole]
  const far = distance(x, [...(first + second)])
  if (far > 1 || far >= Math.min(distance(x, [...first]), distance(x, [...second]))) return null
  return far === 0 ? 'same' : 'near'
}

/** Letters of any Indic script moved onto Devanagari, so one rule covers all. */
function toDevanagari(word: string): string {
  return [...word]
    .map((ch) => {
      const cp = ch.codePointAt(0)!
      const block = BLOCKS.find((b) => cp >= b && cp < b + 0x80)
      return block === undefined ? ch : String.fromCodePoint(cp - block + 0x0900)
    })
    .join('')
}

const HEARD_AS: [RegExp, string][] = [
  [/[कखगघ\u097F]/u, 'k'], [/[चछजझशषस]/u, 's'], [/[टठडढतथदध\u094E]/u, 't'], [/[पफबभव]/u, 'p'],
  [/[मनणङञऩ\u0902\u097A\u097B]/u, 'n'], [/[लळऴ\u097D\u097E]/u, 'l'], [/[रऱऋ\u0943\u097C]/u, 'r'],
]
const SPELT: [RegExp, string][] = [
  [/sch/g, 'sk'], [/tion|sion/g, 'sn'], [/dg/g, 'j'], [/tch|ch|sh/g, 's'], [/ph/g, 'p'], [/gh(?=t)/g, ''], [/^kn/, 'n'], [/ck/g, 'k'],
  [/c(?=[eiy])/g, 's'], [/x/g, 'ks'], [/[cqg]/g, 'k'], [/[zj]/g, 's'], [/[bfvw]/g, 'p'], [/d/g, 't'], [/m/g, 'n'],
]
/** The consonants alone, in seven rough groups. "cycle" and "साइकिल" are both "skl". */
function sounds(word: string): string {
  const bare = /^[a-z]+$/.test(word)
    ? SPELT.reduce((w, [from, to]) => w.replace(from, to), word).replace(/(?!^h)[aeiouyh]/g, '')
    : [...toDevanagari(word)].map((c, i) => (c === 'ह' && i === 0 ? 'h' : (HEARD_AS.find(([r]) => r.test(c))?.[1] ?? ''))).join('')
  return bare.replace(/(.)\1+/g, '$1')
}

export function isLaughter(word: string): boolean {
  const w = toDevanagari(word)
  return /^हा$|^(?:ह[ािीेैोौंँः]*){2,}$|^अ?हा+(?:हा+)*$/u.test(w) || /^(?:b?w?a?h+[aeio]+h*){1,}$/.test(w)
}

type Op = { said?: string[]; heard?: string[]; near?: boolean }

/** A near match costs a little, so a true one always wins. */
const NEAR = 0.1

/** Lines up two word lists with the fewest unmatched words. One word may match two joined ones. */
function align(said: string[], heard: string[]): Op[] {
  const n = said.length
  const m = heard.length
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity))
  const back: { i: number; j: number; near: boolean }[][] = Array.from({ length: n + 1 }, () => [])
  cost[0]![0] = 0
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const from = (di: number, dj: number, match: Match | 'alone') => {
        if (!match || i < di || j < dj) return
        const c = cost[i - di]![j - dj]! + (match === 'alone' ? 1 : match === 'near' ? NEAR : 0)
        if (c < cost[i]![j]!) {
          cost[i]![j] = c
          back[i]![j] = { i: di, j: dj, near: match === 'near' }
        }
      }
      const [s, s1] = [said[i - 1], said[i - 2]]
      const [h, h1] = [heard[j - 1], heard[j - 2]]
      if (s && h) from(1, 1, matchWord(s, h))
      if (s && h && h1) from(1, 2, matchJoined(s, h1, h))
      if (s && h && s1) from(2, 1, matchJoined(h, s1, s))
      // "25" may be heard as one word or as two. Nobody here can say which, so a person looks.
      if (s && h && isNumber(s) !== isNumber(h)) {
        if (asNumber(s) === undefined || asNumber(h) === undefined) from(1, 1, 'near')
        if (isNumber(s) && Number(asNumber(s)) > 10 && h1 && !isNumber(h1)) from(1, 2, 'near')
        if (isNumber(h) && Number(asNumber(h)) > 10 && s1 && !isNumber(s1)) from(2, 1, 'near')
      }
      from(1, 0, 'alone')
      from(0, 1, 'alone')
    }
  }
  const ops: Op[] = []
  for (let i = n, j = m; i > 0 || j > 0; ) {
    const step = back[i]![j]!
    ops.push({
      ...(step.i ? { said: said.slice(i - step.i, i) } : {}),
      ...(step.j ? { heard: heard.slice(j - step.j, j) } : {}),
      ...(step.near ? { near: true } : {}),
    })
    i -= step.i
    j -= step.j
  }
  return ops.reverse()
}

/** Compares what she said with what was heard in the finished clip. */
export function compareWords(said: string, heard: string, face?: Face): WordCheck {
  const missing: string[] = []
  const added: string[] = []
  const near: WordCheck['near'] = []
  let laughSounds = 0
  for (const op of align(toWords(said), toWords(heard))) {
    if (op.said && op.heard) {
      if (op.near) near.push([op.said, op.heard])
      continue
    }
    if (op.said) missing.push(...op.said)
    for (const w of op.heard ?? []) {
      if (face === 'laugh' && isLaughter(w)) laughSounds++
      else added.push(w)
    }
  }
  return { said, heard, missing, added, near, clean: missing.length === 0 && added.length === 0, laughSounds }
}

/** Share of words two transcripts have in common, from 0 to 1. */
export function agreement(a: string, b: string): number {
  const x = toWords(a)
  const y = toWords(b)
  const longest = Math.max(x.length, y.length)
  if (longest === 0) return 0
  const matched = align(x, y).filter((op) => op.said && op.heard)
  const covered = Math.max(
    matched.reduce((s, op) => s + op.said!.length, 0),
    matched.reduce((s, op) => s + op.heard!.length, 0),
  )
  return Math.min(1, covered / longest)
}

/** A line as it is written on the page, word by word. */
export const written = (line: string): string[] => line.split(/\s+/).filter(Boolean)

/** One word the ear heard and when. */
export type Timed = { text: string; start: number | null; end: number | null }

/**
 * Finds the moment each written word is spoken, for lighting it up. A word the ear did not hear gets no time.
 * Nothing is guessed: without a single usable time there are no beats at all.
 */
export function beatsOf(line: string, timed: Timed[]): Beat[] | undefined {
  const parts = <T>(list: T[], text: (x: T) => string) => list.flatMap((x, i) => toWords(text(x)).map((word) => ({ word, i })))
  const said = parts(written(line), (w) => w)
  const heard = parts(timed, (w) => w.text)
  const beats: Beat[] = written(line).map(() => null)
  let s = 0
  let h = 0
  let last = 0
  for (const op of align(said.map((x) => x.word), heard.map((x) => x.word))) {
    const mine = said.slice(s, (s += op.said?.length ?? 0))
    const theirs = heard.slice(h, (h += op.heard?.length ?? 0)).map((x) => timed[x.i]!)
    const from = theirs[0]?.start
    const to = theirs.at(-1)?.end
    // Times must rise, or the light would jump back.
    if (typeof from !== 'number' || typeof to !== 'number' || !(from >= last && to >= from)) continue
    for (const { i } of mine) beats[i] = [beats[i]?.[0] ?? from, to]
    if (mine.length) last = from
  }
  return beats.some(Boolean) ? beats : undefined
}
