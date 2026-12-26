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

/** Whether a line without an end mark is plainly a question. */
export function asks(line: string, lang: Lang): boolean {
  const words = line.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
  // In English the word has to come first: "I know where it is" asks nothing.
  return (lang === 'en-IN' ? words.slice(0, 1) : words).some((w) => SETS[lang].has(w))
}
