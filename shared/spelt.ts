/**
 * Pairs of spellings that sound the same in one language and not in another. The ear writes one, she or a dictionary the other.
 * Everything here works on the letters of one script, before the scripts are laid over each other.
 */
const RULES: [RegExp, [RegExp, string][]][] = [
  // Bengali: "আসব" and "আসবো" are said alike. Long and short i and u are too, wherever they stand.
  [/[\u0980-\u09FF]/, [[/(?<=[\u0995-\u09B9])ো$/, ''], [/ঈ/g, 'ই'], [/ী/g, 'ি'], [/ঊ/g, 'উ'], [/ূ/g, 'ু']]],
  // Gujarati: the same, and the dot at the end of a longer word, "ગયાં", is hardly heard. "માં" (in) and "મા" (mother) are too short for that.
  [/[\u0A80-\u0AFF]/, [[/ઈ/g, 'ઇ'], [/ી/g, 'િ'], [/ઊ/g, 'ઉ'], [/ૂ/g, 'ુ'], [/(?<=...)ં$/, '']]],
  [/[\u0B00-\u0B7F]/, [[/ଈ/g, 'ଇ'], [/ୀ/g, 'ି'], [/ଊ/g, 'ଉ'], [/ୂ/g, 'ୁ']]],
  // Called out loud, the last vowel of a name gets longer: "అమ్మమ్మ" and "అమ్మమ్మా", "മോളെ" and "മോളേ".
  [/[\u0C00-\u0C7F]/, [[/(?<=[\u0C15-\u0C39])ా$/, ''], [/ే$/, 'ె'], [/ో$/, 'ొ'], [/ెయ్య/g, 'య్య']]],
  [/[\u0C80-\u0CFF]/, [[/(?<=[\u0C95-\u0CB9])ಾ$/, ''], [/ೇ$/, 'ೆ'], [/ೋ$/, 'ೊ']]],
  // "എന്റെ" and "എൻ്റെ" are one word, typed in two ways.
  [/[\u0D00-\u0D7F]/, [[/ൻ്റ|ൻറ/g, 'ന്റ'], [/(?<=[\u0D15-\u0D39])ാ$/, ''], [/േ$/, 'െ'], [/ോ$/, 'ൊ']]],
]

export function inOneSpelling(word: string): string {
  const rules = RULES.find(([script]) => script.test(word))?.[1]
  return rules ? rules.reduce((w, [from, to]) => w.replace(from, to), word) : word
}

const at = (ch: string | undefined) => (ch?.codePointAt(0) ?? 0) - 0x0900
/** Where a letter stands in its own block. All Indic blocks have the same order. */
const place = (ch: string | undefined) => at(ch) % 0x80
const isVowel = (ch: string | undefined) => at(ch) >= 0 && place(ch) >= 0x05 && place(ch) <= 0x14
/** The sign that a vowel becomes after a consonant: "এ" is "ে". The first vowel, "a", has none. */
const asSign = (ch: string) => (place(ch) === 0x05 ? '' : String.fromCodePoint(ch.codePointAt(0)! + 0x38))

/** "এ" and "ে", "এর" and "ের": an ending as it stands alone, and as it hangs on a word. */
export const hung = (ending: string): string => (isVowel([...ending][0]) ? asSign([...ending][0]!) + [...ending].slice(1).join('') : ending)

const CHILLU: Record<string, string> = { ൺ: 'ണ', ൻ: 'ന', ർ: 'ര', ൽ: 'ല', ൾ: 'ള' }
const isSouthern = (word: string) => /^[\u0B80-\u0D7F]+$/.test(word)

/**
 * In the south a word that begins with a vowel grows onto the one before it: "തൊപ്പി ഇട്ട്" is said "തൊപ്പിയിട്ട്",
 * "నేను ఎక్కడ" "నేనెక్కడ". Every way in which the two could be written as one. Both words are in each of them.
 */
export function grownTogether(first: string, second: string): string[] {
  if (!isSouthern(first) || !isSouthern(second) || !isVowel([...second][0])) return []
  const block = first.codePointAt(0)! & ~0x7f
  const letter = (p: number) => String.fromCodePoint(block + p)
  const rest = hung(second)
  const last = [...first].at(-1)!
  const before = first.slice(0, -last.length)
  const ways = [first + letter(0x2f) + rest, first + letter(0x35) + rest]
  // A consonant with no vowel of its own takes the new one, and a short u gives way to it.
  if (place(last) === 0x4d || place(last) === 0x41) ways.push(before + rest)
  if (place(last) === 0x02) ways.push(before + letter(0x2e) + rest)
  if (CHILLU[last]) ways.push(before + CHILLU[last] + rest)
  return ways
}
