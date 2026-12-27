import { ME } from './question.ts'
import type { Lang } from './types.ts'
import { saysNot, toWords } from './words.ts'

/** "Who ate the chocolate?" is no question for a child who has just said "I ate the chocolate". Seen in plain code, in all eleven languages. */

/** The one who does it. "Whom" and "whose" are other questions. */
const WHO: Record<Lang, RegExp> = {
  'hi-IN': /^(किसने|किस|कौन)$/, 'mr-IN': /^(कोणी|कुणी|कोण|कोणं|कुणीच)$/, 'bn-IN': /^(কে|কারা)$/, 'gu-IN': /^(કોણે|કોણ)$/, 'pa-IN': /^(ਕਿਸਨੇ|ਕਿਸ|ਕੌਣ|ਕੀਹਨੇ)$/, 'od-IN': /^(କିଏ|କେ)$/,
  'ta-IN': /^(யார்|யாரு)$/, 'te-IN': /^(ఎవరు|ఎవరూ)$/, 'kn-IN': /^(ಯಾರು|ಯಾರ್)$/, 'ml-IN': /^(ആര്|ആരാണ്|ആരാ)$/, 'en-IN': /^(who|whos)$/,
}
/** She herself as the one who does it. */
const I: Record<Lang, RegExp> = {
  'hi-IN': /^(मैंने|मैं|हमने|हम)$/, 'mr-IN': /^(मी|मीच|आम्ही)$/, 'bn-IN': /^(আমি|আমিই|আমরা)$/, 'gu-IN': /^(મેં|હું|અમે)$/, 'pa-IN': /^(ਮੈਂ|ਅਸੀਂ)$/, 'od-IN': /^(ମୁଁ|ମୁ|ଆମେ)$/,
  'ta-IN': /^(நான்|நானே|நான்தான்|நாந்தான்|நாங்க|நாங்கள்)$/, 'te-IN': /^(నేను|నేనే|మేము)$/, 'kn-IN': /^(ನಾನು|ನಾನೇ|ನಾನ್|ನಾವು)$/, 'ml-IN': /^(ഞാൻ|ഞാനാ|ഞാനാണ്|ഞങ്ങൾ)$/, 'en-IN': /^(i|we)$/,
}
/** Where the verb alone says "I": "சாப்பிட்டேன்", "తిన్నాను", "খেয়েছি", "ଖାଇଲି". */
const I_IN_VERB: Partial<Record<Lang, RegExp>> = { 'ta-IN': /..ேன்$/, 'te-IN': /..ాను$/, 'bn-IN': /..(ছি|লাম)$/, 'od-IN': /..ଲି$/ }
/** Then somebody else may have done it, and the question is a good one. */
const SOMEBODY = /^(किसी|कोणीतरी|कुणीतरी|কেউ|કોઈ|કોઈએ|ਕਿਸੇ|କେହି|யாரோ|ఎవరో|ಯಾರೋ|ആരോ|somebody|someone)$/
/** "Who else climbed the tree?" */
const ELSE = /^(और|आणखी|आणखीन|আর|બીજું|બીજા|બીજો|ਹੋਰ|ଆଉ|வேற|வேறு|இன்னும்|ఇంకా|ఇంక|ಬೇರೆ|ಇನ್ನೂ|വേറെ|else|another|other|with|you|your)$/
/** Most of our languages can say "not" in the end of a verb: "খাইনি", "சாப்பிடல", "తినలేదు", "ತಿನ್ನಲಿಲ್ಲ", "കഴിച്ചില്ല". */
const ENDS_IN_NOT = /(নি|ନାହିଁ|ନି|ல்லை|ல்ல|[டகர]ல|లేదు|లేను|ಿಲ್ಲ|ില്ല)$/
/** Helpers and pointing words. They say nothing of what was done. */
const HELPS = new Set(toWords(
  'ने है हैं था थी थे यह ये वह वो सब गया गई गए लिया ली लिए दिया दी दिए रहा रही आहे होता होती होतं हे ते हा ही केलं ছিল আছে এটা ওটা এই সব છે હતો હતી હતું આ એ ਨੇ ਹੈ ਸੀ ਇਹ ਉਹ ਲਿਆ ਲਈ ਦਿੱਤਾ ଅଛି ଥିଲା ଏହା ଏଇଟା ' +
  'இது அது இதை அதை இந்த அந்த ఇది అది దీన్ని ఈ ఆ ಇದು ಅದು ಇದನ್ನು ಅದನ್ನು ಈ ಆ ഇത് അത് ഈ ആ the a an it this that is was has had do'))
/** "Did it", with nothing said of what. */
const DID = new Set(toWords(
  'किया की किए करेगा करेगी केलं केले केली केला করেছে করল করলো করেছিল কোরেছে કર્યું કર્યો કરી ਕੀਤਾ ਕੀਤੀ ਕਰਿਆ କଲା କରିଛି କରିଥିଲା செய்தது செஞ்சது செய்தார் செய்தார்கள் பண்ணது பண்ணாங்க செஞ்சாங்க చేశారు చేసారు చేసింది చేశాడు ಮಾಡಿದರು ಮಾಡಿದ್ದು ಮಾಡಿದ್ದಾರೆ ചെയ്തത് ചെയ്തു did done'))

/** Two words that begin alike: "खाया" and "खाई", "ate" and "ate". One consonant is not enough. */
const alike = (a: string, b: string, latin: boolean): boolean => {
  const n = latin ? Math.min(4, Math.max(3, Math.min(a.length, b.length))) : 2
  return a === b || ([...a].length >= n && [...a].slice(0, n).join('') === [...b].slice(0, n).join(''))
}

export function asksWhoDidIt(question: string, story: string[], lang: Lang): boolean {
  const asked = toWords(question)
  if (!asked.some((w) => WHO[lang].test(w)) || asked.some((w) => ELSE.test(w))) return false
  const latin = lang === 'en-IN'
  const told = asked.filter((w) => !WHO[lang].test(w) && !HELPS.has(w) && !(latin && ME['en-IN'].has(w)))
  const does = (w: string) => I[lang].test(w) || !!I_IN_VERB[lang]?.test(w)
  // "Who is that?" asks for a name.
  if (!told.length) return false
  return story.some((line) => {
    const mine = line.split(/[.!?।॥|,;:]+/u).map((part) => toWords(part)).filter((words) => words.some(does) && !words.some((w) => SOMEBODY.test(w) || saysNot(w) || ENDS_IN_NOT.test(w)))
    if (!mine.length) return false
    // "Who did it?" fits whatever she says she did.
    if (told.every((w) => DID.has(w))) return true
    // The verb stands right after "who" in English and last in our other languages. Helpers are gone already.
    const verb = latin ? told[0]! : told.at(-1)!
    const hers = toWords(line)
    const known = told.filter((w) => hers.some((h) => alike(w, h, latin))).length
    return mine.some((words) => words.some((w) => !I[lang].test(w) && alike(verb, w, latin))) && known >= told.length * 0.6
  })
}
