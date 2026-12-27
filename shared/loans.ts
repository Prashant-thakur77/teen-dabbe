import { HEARD_AS, lettersOf, lips, mergedIn, soundOf, swap, toDevanagari, VOWELS } from './sounds.ts'

/**
 * Words that came with English and are written in many ways: "चॉकलेट", "चाकलेट", "ಚಾಕೊಲೇಟ್", "ಚಾಕ್ಲೇಟ್". The ear picks one of them
 * and a parent another. A word counts as one of these when its consonants are the ones on the left and its clear
 * vowels, up to the last consonant, fit the ones on the right. So "शक्ल", a face, is no school.
 */
const LOANS: [consonants: string, vowels: RegExp][] = [
  ['cklt', /^[uo]*i$/], ['bskt', /^i[iu]{0,2}$/], ['dktr', /^[uo]?$/], ['kmptr', /^i?u$/], ['krkt', /^i+$/], ['plstk', /^i+$/], ['trktr', /^i?$/],
  ['hsptl', /^i$/], ['ptbl', /^u$/], ['skrm', /^i+$/], ['pnsl', /^i+$/], ['krtn', /^u$/], ['hlkptr', /^i+[uo]?$/], ['tlvjn', /^i+$/], ['stsn', /^i+$/],
  // Three consonants or fewer: school, cycle, balloon, ticket, police, jacket, mobile, teacher, camera, train, pizza.
  ['skl', /^u$/], ['skl', /^i{1,2}$/], ['bln', /^i?u$/], ['tkt', /^i{1,2}$/], ['pls', /^[uo]i$/], ['jkt', /^i{1,2}$/], ['mbl', /^[uo]+i+$/], ['tcr', /^i$/], ['kmr', /^i{1,2}$/], ['trn', /^i$/], ['pj', /^i$/],
]
/** Tamil writes several sounds with one letter, so a short word there may be too many others: "சிக்கல்", a tangle, is no cycle. */
const ENOUGH_IN_TAMIL = 4

/** The o is kept apart here: "ਬੋਲਣ", to speak, is no balloon. The y of "सायकल" stands for an i. */
const vowelOf = (c: string): string => (c === 'य' ? 'i' : /[ओऔोौऒॊ]/u.test(c) ? 'o' : soundOf(VOWELS, c))

type Loan = { n: number; first: string; rest: string }
const known = new Map<string, Loan | null>()

/** Which of them a word is or begins with, and what hangs on it: "ಚಾಕಲೇಟನ್ನು" is chocolate with an ending. */
function loanOf(word: string): Loan | null {
  let loan = known.get(word)
  if (loan === undefined) {
    if (known.size > 400) known.clear()
    known.set(word, (loan = find(word)))
  }
  return loan
}
function find(word: string): Loan | null {
  if (!/^[\u0900-\u0D7F]+$/.test(word)) return null
  const letters = lettersOf(word)
  const merge = mergedIn(word)
  const tamil = /[\u0B80-\u0BFF]/.test(word)
  let [hard, soft, between]: [string, string, string] = ['', '', '']
  let found: Loan | null = null
  for (const [i, c] of letters.entries()) {
    const sound = c === 'ह' && i === 0 ? 'h' : soundOf(HEARD_AS, c)
    if (!sound) {
      between += vowelOf(c)
      continue
    }
    hard += sound
    soft += between
    between = ''
    const n = LOANS.findIndex(([l, vowels]) => vowels.test(soft) && (!tamil || l.length >= ENOUGH_IN_TAMIL) && swap(l, merge) === swap(lips(hard), merge))
    // In the south a bare last consonant is often said, and written, with a short u.
    if (n >= 0) found = { n, first: letters[0]!, rest: letters.slice(i + 1).join('').replace(/^्/, '').replace(/^ु$/, /[\u0B80-\u0D7F]/.test(word) ? '' : 'ु') }
  }
  return found
}

export const isLoan = (word: string): boolean => loanOf(word)?.rest === ''

/** One word from English in two spellings. What hangs on it has to be the same. */
export function sameLoan(a: string, b: string): boolean {
  const [x, y] = [loanOf(a), loanOf(b)]
  return !!x && !!y && x.n === y.n && x.first === y.first && x.rest === y.rest
}

/** Cries have no fixed spelling: "श्!", "श्श", "शू" for "hush", "ஐயோ" and "அய்யோ", "उई" and "ऊई". "शी" and "शू" may both be a hush, and are two other things in Marathi, so they never count as each other. */
const CRIES = [
  /^(?:[शष]्)*[शष][ुू]?$|^(?:[शष]्)+$|^[शष]{2,}$|^(?:स्)+$|^s+h+$/u,
  /^(?:[शष]्)*[शष]ी?$|^(?:[शष]्)+$/u,
  /^(?:अइ|अय्|ऐ|ऐय्|अ)यो$/u,
  /^[उऊ]फ्?फ?्?$/u,
  /^[उऊ][इई]$/u,
]
export function sameCry(a: string, b: string): boolean {
  const [x, y] = [a, b].map((w) => toDevanagari(w).replace(/ऽ/g, ''))
  return CRIES.some((cry) => cry.test(x!) && cry.test(y!)) || (/^(वाह?|વાહ?)$/u.test(a) && /^(वाह?|વાહ?)$/u.test(b))
}
