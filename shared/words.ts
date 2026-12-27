import { ABOVE_TEN, inTwoWords, isCounting } from './numbers.ts'
import { grownTogether, hung, inOneSpelling } from './spelt.ts'
import type { Beat, Face, Pair, WordCheck } from './types.ts'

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
    // "cow-টা" is one word: an English one with a Bengali ending.
    .replace(/(?<=[a-z])[-–](?=[\u0900-\u0D7F])/gi, '')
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
  'பூஜ்யம் ஒண்ணு ரெண்டு மூணு நாலு அஞ்சு ஆறு ஏழு எட்டு ஒம்பது பத்து',
]
const NUMBERS = new Map(COUNT.flatMap((row) => row.split(' ').map((w, n) => [normalise(w), String(n)] as const)))
for (const [word, n] of ABOVE_TEN) NUMBERS.set(normalise(word), n)
// "দুটো": Bengali shortens its two before the word that counts.
NUMBERS.set('দু', '2')
const isNumber = (w: string): boolean => /^\p{N}+$/u.test(w)
/** "३" and "तीन" both become "3". */
const asNumber = (w: string): string | undefined =>
  NUMBERS.get(w) ?? (isNumber(w) ? [...w].map((c) => (/[0-9]/.test(c) ? c : String((c.codePointAt(0)! - 0x66) % 0x80))).join('') : undefined)

const TWICE = new Map([['double', 2], ['triple', 3], ['डबल', 2], ['ट्रिपल', 3]])
/** Seven or more digits in a row, said or written, in any of the eleven languages. Counting is not a phone number. */
export function hasLongNumber(line: string): boolean {
  let run: string[] = []
  let times = 1
  const long = () => run.join('').length >= 7 && !isCounting(run)
  // A number in brackets is a number too.
  for (const w of toWords(line.replace(/[()[\]]/g, ' '))) {
    if (TWICE.has(w)) {
      times = TWICE.get(w)!
      continue
    }
    const n = asNumber(w)
    if (n !== undefined) run.push(...Array<string>(times).fill(n))
    else if (long()) return true
    else run = []
    times = 1
  }
  return long()
}

const COUNTED = /^(\p{N}+)([^\p{N}]+)$/u
/** "৩টা" and "তিনটা": a number with the little word that Bengali hangs on it. */
function sameCount(a: string, b: string): boolean {
  const [, digits, rest] = COUNTED.exec(a) ?? []
  return !!digits && !!rest && b.endsWith(rest) && asNumber(b.slice(0, -rest.length)) === asNumber(digits)
}

/** "cow-টা" and "কাউটা": an English word in English letters with an ending of her own language. */
function sameMixed(a: string, b: string): boolean {
  const [, english, ending] = /^([a-z]+)([\u0900-\u0D7F]+)$/.exec(a) ?? []
  // "bus-এ" is "বাসে": the ending hangs on the word as a sign.
  return !!english && !!ending && [ending, hung(ending)].some((end) => !!end && b.length > end.length && b.endsWith(end) && sameSounds(english, b.slice(0, -end.length)))
}

/**
 * `same`: the same word. `spelt`: the same word written another way, which a person may want to look at.
 * `near`: one letter apart, so it may well be another word.
 */
type Match = 'same' | 'spelt' | 'near' | null

/** Words that turn a sentence round, in all eleven languages. */
const NOTS = new Set(
  ('नहीं नही न ना मत नाही नको नका नकोस না নেই নয় নি নাই নহে નથી ન ના નહીં નહિ નહી ਨਹੀਂ ਨਹੀ ਨਾ ਨਾਹੀਂ ਮਤ ନାହିଁ ନାହି ନ ନା ନୁହେଁ ନାହାନ୍ତି ' +
    'இல்லை இல்ல அல்ல வேண்டாம் கூடாது மாட்டேன் மாட்டான் மாட்டாள் లేదు కాదు వద్దు లేను లేడు లేవు ಇಲ್ಲ ಅಲ್ಲ ಬೇಡ ಇಲ್ಲಾ ഇല്ല അല്ല വേണ്ട അരുത് ' +
    'not no never none nobody nothing nor without cannot').split(' ').map(normalise),
)
/** "can't" is one letter away from "can", and says the opposite. */
const NOT = /^(ca|wo|do|does|did|is|are|was|were|has|have|had|must|need|ai|(w|c|sh)ould)nt$/
export const saysNot = (w: string): boolean => NOTS.has(w) || NOT.test(w)

const known = new Map<string, string>()
/** Two spellings of one word look the same after this. A vowel inside a word is left alone: "मरा" died and "मारा" hit. */
function spelling(word: string): string {
  // Each word of a line meets every word that was heard, so its answer is kept for the next one.
  let spelt = known.get(word)
  if (spelt === undefined) {
    if (known.size > 400) known.clear()
    known.set(word, (spelt = respell(word)))
  }
  return spelt
}
function respell(word: string): string {
  // Kannada writes "all" with a long end or a short one.
  word = word.replace(/ಲ್ಲಾ$/, 'ಲ್ಲ')
  if (/^[a-z]+$/.test(word)) return word.replace(/our(?=$|s$|ed$|ful$)/, 'or').replace(/is(?=e$|es$|ed$|ing$)/, 'iz').replace(/ll/g, 'l').replace(/^gray$/, 'grey')
  return toDevanagari(/[\u0B80-\u0BFF]/.test(word) ? inSpokenTamil(word) : inOneSpelling(word))
    .replace(/[\u097A-\u097F]/g, (c) => ({ '\u097A': 'ण्', '\u097B': 'न्', '\u097C': 'र्', '\u097D': 'ल्', '\u097E': 'ळ्', '\u097F': 'क्' })[c]!)
    .replace(/[ङञणनम]्(?=[क-ह])/g, 'ं')
    .replace(/ः/g, '')
    .replace(/ष/g, 'श')
    .replace(/([ौुोू])वा$/, '$1आ').replace(/ये$/, 'ए').replace(/य[िी]$/, 'ई').replace(/ि$/, 'ी').replace(/ु$/, 'ू').replace(/इ$/, 'ई').replace(/उ$/, 'ऊ')
}

/**
 * Tamil writes a joining letter at the end of a word, "அந்தச் சிங்கம்", which belongs to the next one, and it is spoken
 * quite unlike it is written. Both sides are brought to the spoken form, so either counts as the same word.
 */
function inSpokenTamil(word: string): string {
  return word
    .replace(/(?<=...)[கசதப]்$/, '')
    .replace(/^வேண்டும்$/, 'வேணும்').replace(/^இருக்கு$/, 'இருக்குது').replace(/^வெ(?=ச்ச)/, 'வ')
    .replace(/ற்ற/g, 'த்த').replace(/ார்ந்/g, 'ாந்').replace(/ந்தது$/, 'ந்துச்சு')
    .replace(/க்கிறது$/, 'க்குது').replace(/கிறது$/, 'து')
    .replace(/ார்கள்$/, 'ாங்க').replace(/ங்கள்$/, 'ங்க').replace(/(?<=..)ாக$/, 'ா')
    // "Today", "some water" and "did not speak", each as it is written and as it is said.
    .replace(/(?<=ை)க்கி$/, 'க்கு').replace(/(?<=...[யல])ை$/, '')
    .replace(/ுல$/, 'ில்').replace(/ில$/, 'ில்')
}

/**
 * Hindi writes "यह" and "वह" but mostly says "ये" and "वो", and the ear writes down what was said.
 * Whether "है" ends through the nose nobody can hear for sure.
 */
const SPOKEN = new Map([['ये', 'यह'], ['वो', 'वह'], ['हैं', 'है'], ['okay', 'ok'], ['cannot', 'cant'], ['ନାହିଁ', 'ନାହି']].map(([a, b]) => [normalise(a!), normalise(b!)]))
const SHORT: Record<string, string> = { im: 'i am', ive: 'i have', ill: 'i will', id: 'i would', youre: 'you are', youll: 'you will', youve: 'you have', hes: 'he is', shes: 'she is', its: 'it is', thats: 'that is', whats: 'what is', wheres: 'where is', theres: 'there is', were: 'we are', well: 'we will', weve: 'we have', theyre: 'they are', theyll: 'they will', lets: 'let us', wont: 'will not', cant: 'can not', shant: 'shall not' }
/** "I'm" and "I am", "don't" and "do not". */
const isShortFor = (whole: string, two: string): boolean => SHORT[whole] === two || (NOT.test(whole) && `${whole.slice(0, -2)} not` === two)
const inWriting = (w: string): string => SPOKEN.get(w) ?? w

/** One letter in three may differ. Short words must also start with the same letter. */
export function matchWord(a: string, b: string): Match {
  if (a === b) return 'same'
  const [n, m] = [asNumber(a), asNumber(b)]
  if (n !== undefined && m !== undefined) return n === m ? 'same' : null
  if (sameCount(a, b) || sameCount(b, a)) return 'same'
  if (saysNot(a) !== saysNot(b)) return null
  if (sameMixed(a, b) || sameMixed(b, a)) return 'spelt'
  if (/^[a-z]+$/.test(a) !== /^[a-z]+$/.test(b) && !isNumber(a) && !isNumber(b)) return sameSounds(a, b) ? 'spelt' : null
  if (spelling(a) === spelling(b) || inWriting(a) === inWriting(b)) return 'spelt'
  const x = [...a]
  const y = [...b]
  const longer = Math.max(x.length, y.length)
  if (longer < 3) return null
  if (longer <= 4 && x[0] !== y[0]) return null
  const may = Math.floor(longer / 3)
  return Math.abs(x.length - y.length) <= may && distance(x, y) <= may ? 'near' : null
}

/** "मुझसे" against "मुझ से". Both parts have to be there: if the longer word fits one part as well, the other part was lost. */
function matchJoined(whole: string, first: string, second: string): Match {
  if (isShortFor(whole, `${first} ${second}`)) return 'spelt'
  const n = asNumber(whole)
  const two = inTwoWords(first, second)
  if (n !== undefined && two !== undefined) return n === two ? 'same' : null
  // "ice cream" is one word in Indian letters: "आइसक्रीम", "ஐஸ்கிரீம்".
  const isEnglish = (w: string) => /^[a-z]+$/.test(w)
  if (isEnglish(first) && isEnglish(second) && !isEnglish(whole)) return sameSounds(first + second, whole) ? 'spelt' : null
  if (isEnglish(whole) && !isEnglish(first) && !isEnglish(second)) return sameSounds(whole, first + second) ? 'spelt' : null
  if (grownTogether(first, second).some((one) => spelling(one) === spelling(whole))) return 'spelt'
  const x = [...whole]
  const both = [...(first + second)]
  // Most pairs end here, long before any counting.
  if (Math.abs(x.length - both.length) > 1) return null
  const far = distance(x, both)
  if (far > 1 || far >= Math.min(distance(x, [...first]), distance(x, [...second]))) return null
  return far === 0 ? 'same' : spelling(whole) === spelling(first + second) ? 'spelt' : 'near'
}

/** Letters of any Indic script moved onto Devanagari, so one rule covers all. */
export function toDevanagari(word: string): string {
  return [...word]
    .map((ch) => {
      const cp = ch.codePointAt(0)!
      const block = BLOCKS.find((b) => cp >= b && cp < b + 0x80)
      return block === undefined ? ch : String.fromCodePoint(cp - block + 0x0900)
    })
    .join('')
}

/** English letters and Indian ones, brought down to the same few sounds. */
export const HEARD_AS: [RegExp, string][] = [
  [/[कख\u097F]/u, 'k'], [/[गघ]/u, 'g'], [/[चछ]/u, 'c'], [/[जझ]/u, 'j'], [/[शषस]/u, 's'], [/[टठतथ\u094E]/u, 't'], [/[डढदध]/u, 'd'], [/[पफ]/u, 'p'], [/[बभ]/u, 'b'], [/व/u, 'v'],
  [/म/u, 'm'], [/[नणङञऩ\u0902\u097A\u097B]/u, 'n'], [/[लळऴ\u097D\u097E]/u, 'l'], [/[रऱऋ\u0943\u097C]/u, 'r'],
]
const SPELT: [RegExp, string][] = [
  [/sch/g, 'sk'], [/tion|sion/g, 'sn'], [/dg/g, 'j'], [/tch|ch/g, '1'], [/sh/g, 's'], [/ph/g, 'p'], [/gh(?=t)/g, ''], [/^kn/, 'n'], [/ck/g, 'k'],
  // The w of "cow" is a vowel, the w of "tower" is not.
  [/(?<=[aeo])w(?![aeiou])/g, ''],
  [/c(?=[eiy])/g, 's'], [/x/g, 'ks'], [/[cq]/g, 'k'], [/1/g, 'c'], [/z/g, 'j'], [/f/g, 'p'], [/w/g, 'v'], [/([a-z])\1/g, '$1'],
]
/** Some scripts write one letter for two sounds: a Tamil "ப" is the p in "paper" and the b in "bus", a Bengali "ভ" is b and v. */
const ONE_LETTER: [RegExp, [RegExp, string][]][] = [
  [/[\u0B80-\u0BFF]/, [[/g/g, 'k'], [/d/g, 't'], [/b/g, 'p'], [/[cj]/g, 's']]],
  [/[\u0980-\u09FF\u0B00-\u0B7F]/, [[/v/g, 'b']]],
]
const swap = (word: string, rules: [RegExp, string][]) => rules.reduce((w, [from, to]) => w.replace(from, to), word)
// Before a lip sound the dot of an Indian script is an m: "नंबर".
const lips = (w: string) => w.replace(/n(?=[pb])/g, 'm')

/** The consonants alone. "cycle" and "साइकिल" are both "skl". The g of "gift" is not the g of "magic", nor the th of "three" that of "mother", so an English word may have several. */
function sameSounds(a: string, b: string): boolean {
  const [english, indian] = /^[a-z]+$/.test(a) ? [a, b] : [b, a]
  const merge = ONE_LETTER.find(([script]) => script.test(indian))?.[1] ?? []
  const there = swap(lips([...toDevanagari(indian).replace(/(.)्\1/gu, '$1')].map((c, i) => (c === 'ह' && i === 0 ? 'h' : (HEARD_AS.find(([r]) => r.test(c))?.[1] ?? ''))).join('')), merge)
  if (!there) return false
  return [english, english.replace(/g(?=[eiy])/g, 'j')].some((g) =>
    [g, g.replace(/th/g, 'd')].some((w) => swap(lips(swap(w, SPELT).replace(/(?!^h)[aeiouyh]/g, '')), merge) === there))
}

export function isLaughter(word: string): boolean {
  const w = toDevanagari(word)
  return /^हा$|^(?:ह[ािीेैोौंँः]*){2,}$|^अ?हा+(?:हा+)*$/u.test(w) || /^b?w?a?h+a+h*$|^(?:b?w?a?h+[aeio]+h*){2,}$/.test(w)
}
/** "he" is a word and "he he" is a laugh. */
const laughs = (word: string, heard: string[]) => isLaughter(word) || (isLaughter(word + word) && heard.some((w, i) => w === word && heard[i + 1] === word))

type Op = { said?: string[]; heard?: string[]; as: Match }

/** What a match costs. A word that stands alone costs 1, and the truest match always wins. */
const COST = { same: 0, spelt: 0.05, near: 0.1, alone: 1 } as const

/** Lines up two word lists with the fewest unmatched words. Equal words at both ends are in place already, and in most lines that is all of them. */
function align(said: string[], heard: string[]): Op[] {
  const most = Math.min(said.length, heard.length)
  let lead = 0
  while (lead < most && said[lead] === heard[lead]) lead++
  let tail = 0
  while (tail < most - lead && said.at(-1 - tail) === heard.at(-1 - tail)) tail++
  const same = (word: string): Op => ({ said: [word], heard: [word], as: 'same' })
  return [
    ...said.slice(0, lead).map(same),
    ...lineUp(said.slice(lead, said.length - tail), heard.slice(lead, heard.length - tail)),
    ...said.slice(said.length - tail).map(same),
  ]
}

/** One word may match two joined ones. */
function lineUp(said: string[], heard: string[]): Op[] {
  const n = said.length
  const m = heard.length
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity))
  const back: { i: number; j: number; as: Match }[][] = Array.from({ length: n + 1 }, () => [])
  cost[0]![0] = 0
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const from = (di: number, dj: number, match: Match | 'alone') => {
        if (!match || i < di || j < dj) return
        const c = cost[i - di]![j - dj]! + COST[match]
        if (c < cost[i]![j]!) {
          cost[i]![j] = c
          back[i]![j] = { i: di, j: dj, as: match === 'alone' ? null : match }
        }
      }
      const [s, s1] = [said[i - 1], said[i - 2]]
      const [h, h1] = [heard[j - 1], heard[j - 2]]
      if (s && h) from(1, 1, matchWord(s, h))
      if (s && h && h1) from(1, 2, matchJoined(s, h1, h))
      if (s && h && s1) from(2, 1, matchJoined(h, s1, s))
      // "25" may be heard as one word or as two. Where the words are not known here, it may be another number, so it counts as changed.
      if (s && h && isNumber(s) !== isNumber(h)) {
        // Up to ten the words are known in every language, and "3" against any other word means that the number was lost.
        const digits = isNumber(s) ? s : h
        const word = isNumber(s) ? h : s
        const open = (a: string, b: string) => inTwoWords(a, b) === undefined && !isNumber(a) && !saysNot(a) && !saysNot(b)
        if (Number(asNumber(digits)) > 10 && asNumber(word) === undefined && !saysNot(word)) from(1, 1, 'near')
        if (isNumber(s) && Number(asNumber(s)) > 10 && h1 && open(h1, h)) from(1, 2, 'near')
        if (isNumber(h) && Number(asNumber(h)) > 10 && s1 && open(s1, s)) from(2, 1, 'near')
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
      as: step.as,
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
  const near: Pair[] = []
  const changed: Pair[] = []
  let laughSounds = 0
  const all = toWords(heard)
  for (const op of align(toWords(said), all)) {
    if (op.said && op.heard) {
      if (op.as !== 'same') near.push([op.said, op.heard])
      if (op.as === 'near') changed.push([op.said, op.heard])
      continue
    }
    if (op.said) missing.push(...op.said)
    for (const w of op.heard ?? []) {
      if (face === 'laugh' && laughs(w, all)) laughSounds++
      else added.push(w)
    }
  }
  // A laugh she typed counts as heard when there was a laugh, however it was written down.
  const lost = face === 'laugh' && laughSounds ? missing.filter((w) => !laughs(w, toWords(said))) : missing
  return { said, heard, missing: lost, added, near, changed, clean: lost.length + added.length + changed.length === 0, laughSounds }
}

/** Where two hearings of one recording differ: a word lost, added, or perhaps another one. The first hearing's words are on the left. */
export function differences(one: string, other: string): Pair[] {
  return align(toWords(one), toWords(other)).flatMap((op): Pair[] => (op.as === 'same' || op.as === 'spelt' ? [] : [[op.said ?? [], op.heard ?? []]]))
}

/** A line as it is written on the page, word by word. */
export const written = (line: string): string[] => line.split(/\s+/).filter(Boolean)

/** Words are compared in one spelling. This gives them back as they stand in `line`, for a person to read. */
export function asWritten(words: string[], line: string): string[] {
  const own = new Map(written(line).flatMap((w) => (toWords(w).length === 1 ? [[toWords(w)[0]!, w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')] as const] : [])))
  return words.map((w) => own.get(w) ?? w)
}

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
