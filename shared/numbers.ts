/** Eleven to a hundred as Hindi says them. Every one is a word of its own. Another usual spelling stands after a slash. */
const HINDI = ('ग्यारह बारह तेरह चौदह पंद्रह/पन्द्रह सोलह सत्रह अठारह/अट्ठारह उन्नीस बीस ' +
  'इक्कीस बाईस/बाइस तेईस/तेइस चौबीस पच्चीस छब्बीस सत्ताईस/सत्ताइस अट्ठाईस/अट्ठाइस उनतीस/उन्तीस तीस ' +
  'इकतीस/इकत्तीस बत्तीस तैंतीस/तेंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस/उन्तालीस चालीस ' +
  'इकतालीस बयालीस तैंतालीस/तेतालीस चवालीस/चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास/उन्चास पचास ' +
  'इक्यावन बावन तिरपन/तिरेपन चौवन/चौअन पचपन छप्पन सत्तावन अट्ठावन/अठावन उनसठ साठ ' +
  'इकसठ बासठ तिरसठ/तिरेसठ चौंसठ/चौसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर ' +
  'इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी/उनासी अस्सी ' +
  'इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी/अठासी नवासी नब्बे ' +
  'इक्यानवे/इक्यानबे बानवे/बानबे तिरानवे/तिरानबे चौरानवे/चौरानबे पचानवे/पंचानवे छियानवे/छियानबे सत्तानवे/सत्तानबे अट्ठानवे/अठानवे निन्यानवे/निन्यानबे सौ').split(' ')
const TEENS = 'eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const UNITS = 'one two three four five six seven eight nine'.split(' ')

/** Words for eleven and more, one word each. */
export const ABOVE_TEN: [string, string][] = [
  ...HINDI.flatMap((words, i) => words.split('/').map((w): [string, string] => [w, String(i + 11)])),
  ...TEENS.map((w, i): [string, string] => [w, String(i + 11)]),
  ...TENS.map((w, i): [string, string] => [w, String((i + 2) * 10)]),
]
const PAIRS = new Map([
  ...TENS.flatMap((ten, t) => UNITS.map((unit, u) => [`${ten} ${unit}`, String((t + 2) * 10 + u + 1)] as const)),
  ...['a', 'one'].map((w) => [`${w} hundred`, '100'] as const), ['एक सौ', '100'] as const,
])
/** "twenty five" is one number in two words. */
export const inTwoWords = (first: string, second: string): string | undefined => PAIRS.get(`${first} ${second}`)

/** Seven or more digits that are a game of counting or a very large number, and not a phone number. */
export function isCounting(run: string[]): boolean {
  if (run.length === 1) return /^[1-9]\d?0{5,}$/.test(run[0]!)
  if (run.some((n) => n.length > 3)) return false
  const steps = (list: string[]) => list.length > 1 && Number(list[1]) !== Number(list[0]) && list.every((n, i) => i === 0 || Number(n) - Number(list[i - 1]) === Number(list[1]) - Number(list[0]))
  if (run.length > 2 && steps(run)) return true
  // "One two three! One two three!"
  return [2, 3, 4, 5].some((size) => run.length >= size * 2 && run.length % size === 0 && steps(run.slice(0, size)) && run.every((n, i) => n.length < 3 && n === run[i % size]))
}
