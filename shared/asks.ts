import type { Lang } from './types.ts'

/**
 * Words that make a line a question wherever they stand. Whoever types a line in a hurry leaves the mark out, and
 * without it the voice says "where has my mango gone" like a piece of news. Words that also praise or measure
 * ("how nice", "so many") are left out on purpose.
 */
const WORDS: Record<Lang, string> = {
  'hi-IN': 'क्या कहाँ कहां कौन क्यों क्यूँ कब कैसे किसने किसका किसकी किसको किसे किधर',
  'mr-IN': 'काय कुठे कुठं कोण कधी कसे कसं कोणी कोणाचा कोणाची कोणाला',
  'bn-IN': 'কী কোথায় কে কেন কবে কখন কাকে',
  'ta-IN': 'என்ன எங்கே எங்க யார் யாரு ஏன் எப்படி எப்போது எப்போ',
  'te-IN': 'ఏమిటి ఏమి ఏం ఎక్కడ ఎవరు ఎందుకు ఎప్పుడు ఎలా',
  'kn-IN': 'ಏನು ಎಲ್ಲಿ ಯಾರು ಯಾಕೆ ಏಕೆ ಯಾವಾಗ ಹೇಗೆ',
  'ml-IN': 'എന്ത് എന്താ എവിടെ ആര് ആരാ എന്തിന് എന്തുകൊണ്ട് എപ്പോൾ എങ്ങനെ',
  'gu-IN': 'શું ક્યાં કોણ કેમ ક્યારે કોણે',
  'pa-IN': 'ਕੀ ਕਿੱਥੇ ਕੌਣ ਕਿਉਂ ਕਦੋਂ ਕਿਵੇਂ ਕਿਸਨੇ',
  'od-IN': 'କଣ କେଉଁଠି କିଏ କାହିଁକି କେବେ କେମିତି',
  'en-IN': 'where who why what when how',
}
const SETS = Object.fromEntries(Object.entries(WORDS).map(([lang, words]) => [lang, new Set(words.normalize('NFC').split(' '))])) as Record<Lang, Set<string>>

const HELPS = new Set('is are am was were do does did will would can could shall should has have had may might must'.split(' '))
const DOER = /^(i|you|he|she|it|we|they|the|a|an|my|your|his|her|our|their|this|that|there|these|those|any|some|anyone|somebody|papa|mummy|grandma|grandpa)$/
/** "Is it raining" asks. "Do the dishes" and "have a mango" do not. */
const helpsFirst = (first: string, second = '') => HELPS.has(first) && (/^(do|have)$/.test(first) ? /^(i|you|we|they)$/.test(second) : DOER.test(second))
/** "When did he come" asks, "when he came" does not. "What a big mango" is a shout. */
function asksInEnglish([first, second, third]: string[]): boolean {
  if (first && helpsFirst(first, second)) return true
  if (first === 'when') return HELPS.has(second!)
  if (first === 'how') return HELPS.has(second!) || HELPS.has(third!) || /^(many|much|come|about|long|old|far)$/.test(second!)
  return SETS['en-IN'].has(first!) && !(first === 'what' && /^an?$/.test(second!))
}
/** Words for knowing, and after the bar those that turn it into a question again: you, and who. */
const KNOW: Record<Exclude<Lang, 'en-IN'>, string> = {
  'hi-IN': 'पता मालूम याद जानता जानती जानते | तुम तू आप तुम्हें तुझे आपको क्या किसे किसको कौन',
  'mr-IN': 'माहित माहीत ठाऊक आठवतं | तू तुला तुम्ही तुम्हाला कोण कोणाला काय',
  'bn-IN': 'জানি জানে জানিনা | তুমি তুই আপনি কে কাকে',
  'ta-IN': 'தெரியும் தெரியாது தெரியல தெரியலை | நீ உனக்கு உங்களுக்கு யாருக்கு யார்',
  'te-IN': 'తెలుసు తెలియదు తెలీదు | నీకు మీకు ఎవరికి ఎవరు',
  'kn-IN': 'ಗೊತ್ತು ಗೊತ್ತಿಲ್ಲ | ನಿನಗೆ ನಿಂಗೆ ನಿಮಗೆ ಯಾರಿಗೆ ಯಾರು',
  'ml-IN': 'അറിയാം അറിയില്ല | നിനക്ക് നിങ്ങൾക്ക് ആർക്ക് ആര്',
  'gu-IN': 'ખબર યાદ જાણું | તું તને તમે તમને કોને કોણ',
  'pa-IN': 'ਪਤਾ ਯਾਦ ਜਾਣਦਾ ਜਾਣਦੀ | ਤੂੰ ਤੈਨੂੰ ਤੁਸੀਂ ਤੁਹਾਨੂੰ ਕੌਣ ਕਿਸਨੂੰ',
  'od-IN': 'ଜାଣେ ଜାଣିଛି ଜଣା | ତୁ ତତେ ତୁମେ ତୁମକୁ ଆପଣ କିଏ କାହାକୁ',
}
/** "मुझे पता है वो कहाँ है": whoever says what they know, or that nobody knows, asks nothing. */
function tellsWhatIsKnown(words: string[], lang: Exclude<Lang, 'en-IN'>): boolean {
  const [know, ask] = KNOW[lang].normalize('NFC').split(' | ').map((list) => list.split(' '))
  // "I know who it is": only a "who" at the start asks.
  return words.some((w) => know!.includes(w)) && !words.some((w, i) => ask!.includes(w) && (i === 0 || !SETS[lang].has(w)))
}

/** Whether a line without an end mark is plainly a question. */
export function asks(line: string, lang: Lang): boolean {
  const words = line.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
  // In English the word has to come first: "I know where it is" asks nothing.
  if (lang === 'en-IN') return asksInEnglish(words)
  return words.some((w) => SETS[lang].has(w)) && !tellsWhatIsKnown(words, lang)
}
