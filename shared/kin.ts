import type { Lang } from './types.ts'
import { toWords } from './words.ts'

type Who = 'grandfather' | 'grandmother' | 'mothersFather' | 'mothersMother' | 'mother' | 'father' | 'brother' | 'youngerBrother' | 'sister' | 'youngerSister' | 'mothersBrother' | 'fathersBrother' | 'fathersSister' | 'mothersSister'

/**
 * What a family calls its own people. "दादा" is a grandfather in Hindi and a big brother in Marathi and Bengali, and a
 * translator that only changes the letters turns one into the other. The first word is the usual one.
 * `brother` and `sister` are the elder ones: Tamil and most others have a word of their own for each, and a word for both stands in both rows.
 */
const KIN: Record<Lang, Record<Who, string>> = {
  'hi-IN': { grandfather: 'दादा दादाजी दादू', grandmother: 'दादी दादीजी', mothersFather: 'नाना नानाजी नानू', mothersMother: 'नानी नानीजी', mother: 'माँ मम्मी मम्मा माता अम्मी', father: 'पापा पिताजी पिता डैडी बाबूजी अब्बू', brother: 'भैया भइया भाई', youngerBrother: 'भाई', sister: 'दीदी बहन', youngerSister: 'बहन', mothersBrother: 'मामा मामाजी मामू अंकल', fathersBrother: 'चाचा चाचू चाचाजी ताऊ ताऊजी काका अंकल', fathersSister: 'बुआ आंटी', mothersSister: 'मौसी मासी आंटी' },
  'mr-IN': { grandfather: 'आजोबा आबा', grandmother: 'आजी', mothersFather: 'आजोबा आबा', mothersMother: 'आजी', mother: 'आई माता मम्मी', father: 'बाबा पप्पा वडील', brother: 'दादा भाऊ', youngerBrother: 'भाऊ', sister: 'ताई दीदी बहीण', youngerSister: 'बहीण', mothersBrother: 'मामा अंकल', fathersBrother: 'काका काकू चुलते अंकल', fathersSister: 'आत्या आंटी', mothersSister: 'मावशी आंटी' },
  'bn-IN': { grandfather: 'দাদু ঠাকুরদা ঠাকুরদাদা', grandmother: 'ঠাকুমা ঠাম্মা ঠাম্মি দাদি', mothersFather: 'দাদু নানা', mothersMother: 'দিদা দিদিমা নানি', mother: 'মা মাম্মি আম্মু', father: 'বাবা পাপা আব্বু', brother: 'দাদা ভাইয়া', youngerBrother: 'ভাই', sister: 'দিদি আপু', youngerSister: 'বোন', mothersBrother: 'মামা মামু আঙ্কেল', fathersBrother: 'কাকা কাকু জ্যাঠা জেঠু জ্যেঠু চাচা আঙ্কেল', fathersSister: 'পিসি ফুফু আন্টি', mothersSister: 'মাসি খালা আন্টি' },
  'gu-IN': { grandfather: 'દાદા', grandmother: 'દાદી બા', mothersFather: 'નાના', mothersMother: 'નાની', mother: 'મમ્મી મા માતા બા', father: 'પપ્પા પિતા બાપુજી', brother: 'ભાઈ મોટાભાઈ', youngerBrother: 'ભાઈ', sister: 'દીદી બહેન બેન', youngerSister: 'બહેન બેન', mothersBrother: 'મામા અંકલ', fathersBrother: 'કાકા અંકલ', fathersSister: 'ફોઈ ફઈ આંટી', mothersSister: 'માસી આંટી' },
  'pa-IN': { grandfather: 'ਦਾਦਾ ਦਾਦੇ ਬਾਬਾ', grandmother: 'ਦਾਦੀ ਬੇਬੇ', mothersFather: 'ਨਾਨਾ ਨਾਨੇ', mothersMother: 'ਨਾਨੀ', mother: 'ਮਾਂ ਮੰਮੀ ਮੰਮਾ ਮਾਤਾ', father: 'ਪਾਪਾ ਡੈਡੀ ਪਿਤਾ ਬਾਪੂ', brother: 'ਵੀਰ ਵੀਰਾ ਵੀਰੇ ਭਰਾ ਭਾਈ', youngerBrother: 'ਵੀਰ ਵੀਰਾ ਵੀਰੇ ਭਰਾ', sister: 'ਦੀਦੀ ਭੈਣ', youngerSister: 'ਭੈਣ', mothersBrother: 'ਮਾਮਾ ਮਾਮੇ ਅੰਕਲ', fathersBrother: 'ਚਾਚਾ ਚਾਚੇ ਤਾਇਆ ਤਾਏ ਅੰਕਲ', fathersSister: 'ਭੂਆ ਆਂਟੀ', mothersSister: 'ਮਾਸੀ ਆਂਟੀ' },
  'od-IN': { grandfather: 'ଜେଜେ ଜେଜେବାପା', grandmother: 'ଜେଜେମା ଜେଜେମାଆ ଠାକୁରମା', mothersFather: 'ଅଜା', mothersMother: 'ଆଈ', mother: 'ମା ମାଆ ବୋଉ ମମି', father: 'ବାପା ପାପା', brother: 'ଭାଇ ଭାଇନା', youngerBrother: 'ଭାଇ', sister: 'ଅପା ନାନୀ ଦିଦି ଭଉଣୀ', youngerSister: 'ଭଉଣୀ', mothersBrother: 'ମାମୁଁ ମାମୁ ମାମା ଅଙ୍କଲ', fathersBrother: 'କକା କକେଇ ବଡ଼ବାପା ଅଙ୍କଲ', fathersSister: 'ପିଉସୀ ଆଣ୍ଟି', mothersSister: 'ମାଉସୀ ଆଣ୍ଟି' },
  'ta-IN': { grandfather: 'தாத்தா', grandmother: 'பாட்டி', mothersFather: 'தாத்தா', mothersMother: 'பாட்டி அம்மம்மா', mother: 'அம்மா தாய் மம்மி', father: 'அப்பா தந்தை டாடி', brother: 'அண்ணா அண்ணன் அண்ணே', youngerBrother: 'தம்பி', sister: 'அக்கா', youngerSister: 'தங்கச்சி தங்கை', mothersBrother: 'மாமா அங்கிள்', fathersBrother: 'சித்தப்பா பெரியப்பா அங்கிள்', fathersSister: 'அத்தை ஆன்ட்டி', mothersSister: 'சித்தி பெரியம்மா ஆன்ட்டி' },
  'te-IN': { grandfather: 'తాత తాతయ్య తాతగారు', grandmother: 'నానమ్మ నాయనమ్మ బామ్మ మామ్మ అవ్వ', mothersFather: 'తాత తాతయ్య తాతగారు', mothersMother: 'అమ్మమ్మ అవ్వ', mother: 'అమ్మ తల్లి మమ్మీ', father: 'నాన్న తండ్రి డాడీ', brother: 'అన్న అన్నయ్య', youngerBrother: 'తమ్ముడు తమ్ముడి', sister: 'అక్క అక్కయ్య', youngerSister: 'చెల్లి చెల్లెలు చెల్లెలి చెల్లాయి', mothersBrother: 'మామయ్య మావయ్య మామ మేనమామ అంకుల్', fathersBrother: 'బాబాయి బాబాయ్ పెదనాన్న చిన్నాన్న అంకుల్', fathersSister: 'అత్త అత్తయ్య మేనత్త ఆంటీ', mothersSister: 'పిన్ని పెద్దమ్మ ఆంటీ' },
  'kn-IN': { grandfather: 'ತಾತ ಅಜ್ಜ', grandmother: 'ಅಜ್ಜಿ', mothersFather: 'ತಾತ ಅಜ್ಜ', mothersMother: 'ಅಜ್ಜಿ', mother: 'ಅಮ್ಮ ತಾಯಿ ಮಮ್ಮಿ', father: 'ಅಪ್ಪ ತಂದೆ ಪಪ್ಪ', brother: 'ಅಣ್ಣ', youngerBrother: 'ತಮ್ಮ', sister: 'ಅಕ್ಕ', youngerSister: 'ತಂಗಿ', mothersBrother: 'ಮಾಮ ಮಾವ ಸೋದರಮಾವ ಅಂಕಲ್', fathersBrother: 'ಚಿಕ್ಕಪ್ಪ ದೊಡ್ಡಪ್ಪ ಕಾಕ ಅಂಕಲ್', fathersSister: 'ಅತ್ತೆ ಸೋದರತ್ತೆ ಆಂಟಿ', mothersSister: 'ಚಿಕ್ಕಮ್ಮ ದೊಡ್ಡಮ್ಮ ಆಂಟಿ' },
  'ml-IN': { grandfather: 'മുത്തച്ഛൻ മുത്തശ്ശൻ അപ്പൂപ്പൻ അച്ചാച്ചൻ', grandmother: 'മുത്തശ്ശി അമ്മൂമ്മ അച്ഛമ്മ', mothersFather: 'മുത്തച്ഛൻ മുത്തശ്ശൻ അപ്പൂപ്പൻ അച്ചാച്ചൻ', mothersMother: 'മുത്തശ്ശി അമ്മൂമ്മ അമ്മമ്മ', mother: 'അമ്മ മമ്മി', father: 'അച്ഛൻ അപ്പൻ പപ്പ ഡാഡി', brother: 'ചേട്ടൻ ഏട്ടൻ അണ്ണൻ', youngerBrother: 'അനിയൻ', sister: 'ചേച്ചി', youngerSister: 'അനിയത്തി', mothersBrother: 'അമ്മാവൻ മാമൻ മാമ അമ്മാമൻ അങ്കിൾ', fathersBrother: 'ചെറിയച്ഛൻ വല്യച്ഛൻ ഇളയച്ഛൻ ചിറ്റപ്പൻ കൊച്ചച്ഛൻ അങ്കിൾ', fathersSister: 'അമ്മായി അപ്പച്ചി ആന്റി', mothersSister: 'ചെറിയമ്മ വല്യമ്മ കുഞ്ഞമ്മ ഇളയമ്മ ചിറ്റ ആന്റി' },
  'en-IN': { grandfather: 'grandpa grandfather granddad grandad dada dadaji', grandmother: 'grandma grandmother granny dadi', mothersFather: 'grandpa grandfather granddad grandad nana', mothersMother: 'grandma grandmother granny nani', mother: 'mummy mom mum mommy mama mother', father: 'papa dad daddy father', brother: 'brother bhaiya', youngerBrother: 'brother', sister: 'sister didi', youngerSister: 'sister', mothersBrother: 'uncle mama', fathersBrother: 'uncle chacha', fathersSister: 'aunt aunty auntie bua', mothersSister: 'aunt aunty auntie masi mausi' },
}
const WHO = Object.keys(KIN['hi-IN']) as Who[]

/**
 * Endings that a language hangs on these words. Only known ones count on her side: "ಅಕ್ಕ" is a sister and "ಅಕ್ಕಿ" is
 * rice, "అన్న" is a brother and "అన్నం" is a meal.
 */
const ENDING: Record<Lang, RegExp> = {
  'hi-IN': /^(जी)?$/, 'pa-IN': /^(ਜੀ)?$/, 'en-IN': /^s?$/,
  'mr-IN': /^(ं?(ना|नी|ने|ला|शी|च्?[याीेा]*))?$/, 'gu-IN': /^(જી)?(ને|ની|નો|ના|નું|નાં|એ|થી)?$/,
  'bn-IN': /^(র|রা|কে|দের|টা|টি|ও)?$/, 'od-IN': /^(ଙ୍କ.*|ର|କୁ|ରେ|ଟି)?$/,
  'ta-IN': /^(ன?[வுகனயோ].*)?$/, 'te-IN': /^(ా|ని|ను|కి|కు|తో|గారు|గారి.*|య్య.*|లు|ల)?$/,
  'kn-IN': /^(ಾ|ನ.*|ಗೆ.*|ಳ.*|ಂದ.*|ಯ.*)?$/, 'ml-IN': /^(യ.*|ക്ക.*|യ്ക്ക.*)?$/,
}
/** Malayalam and Tamil change the last letter of a man's word before an ending: "അച്ഛൻ", "അച്ഛന്റെ". */
const stem = (w: string) => w.replace(/[ൻன]്?$/u, '')

const named = (lang: Lang) => WHO.flatMap((who) => KIN[lang][who].split(' ').map((w) => ({ who, word: toWords(w)[0]! })))
const table = Object.fromEntries(Object.keys(KIN).map((l) => [l, named(l as Lang)])) as Record<Lang, { who: Who; word: string }[]>

/** Cries. "ও মা!" is "oh my!" and calls nobody, so no mother is looked for in the translation. Only set phrases: "अरे पापा" may well be her father. */
const CRIES: Record<Lang, string> = {
  'hi-IN': 'ओह माँ, हाय माँ, हाय मेरी माँ, हाय मम्मी, ओ माँ, ओ मेरी माँ, उई माँ, ऊई माँ, माँ रे, हे माँ',
  'mr-IN': 'अरे बाबा, अरे बाबा रे, रे बाबा, बाबा रे, बाबा गं, ओ बाबा, अगं आई, अग आई, आई गं, आई ग, ओ आई',
  'bn-IN': 'ওহ মা, ওহ বাবা, ও মা, ওরে মা, হায় মা, মা গো, মা রে, ও বাবা, ওরে বাবা, আরে বাবা, উরে বাবা, বাবা রে, বাবা গো, না বাবা',
  'gu-IN': 'ઓહ મા, ઓ મા, ઓય મા, હાય મા, અરે મા, મા રે, ઓ મા રે, ઓ બા રે',
  'pa-IN': 'ਓਹ ਮਾਂ, ਹਾਏ ਮਾਂ, ਹਾਏ ਮੇਰੀ ਮਾਂ, ਓ ਮਾਂ, ਉਈ ਮਾਂ, ਹਾਏ ਮੰਮੀ, ਓ ਬਾਬਾ, ਅਰੇ ਬਾਬਾ, ਨਾ ਬਾਬਾ',
  'od-IN': 'ଓହ ମା, ଓ ମା, ହାୟ ମା, ମା ଲୋ, ବୋଉ ଲୋ, ଆଲୋ ମା, ଆରେ ବାପା, ଆରେ ବାପା ରେ, ବାପା ରେ, ବାପା ଲୋ, ଓ ବାପା',
  'ta-IN': 'ஐயோ அம்மா, அய்யோ அம்மா, ஐயையோ அம்மா, அய்யய்யோ அம்மா, ஐயோ அப்பா, அய்யோ அப்பா, ஓ அம்மா',
  'te-IN': 'అయ్యో అమ్మ, అయ్యో అమ్మా, ఓ అమ్మ, ఓ అమ్మా, అమ్మ బాబోయ్, ఓరి నాన్న, ఓరి నాన్నో, ఓరి నాయనో',
  'kn-IN': 'ಅಯ್ಯೋ ಅಮ್ಮ, ಅಯ್ಯೋ ಅಮ್ಮಾ, ಓ ಅಮ್ಮ, ಅಯ್ಯೋ ಅಪ್ಪ, ಅಯ್ಯೋ ಅಪ್ಪಾ',
  'ml-IN': 'അയ്യോ അമ്മ, അയ്യോ അമ്മേ, എന്റെ അമ്മേ, എന്റെ അമ്മോ',
  'en-IN': 'oh brother, oh mother, oh mama, oh mamma, mamma mia, mama mia',
}
const cries = Object.fromEntries(Object.entries(CRIES).map(([l, all]) => [l, all.split(', ').map((c) => toWords(c))])) as Record<Lang, string[][]>
/** Where the words of a cry stand in a line. */
function cried(words: string[], lang: Lang): Set<number> {
  const at = words.flatMap((_, i) => cries[lang].filter((c) => c.every((w, j) => words[i + j] === w)).flatMap((c) => c.map((_, j) => i + j)))
  return new Set(at)
}

/** "ತಮ್ಮ" is also "their own" in Kannada, so she may not have meant a brother. */
const ALSO_ELSE = new Set(['ತಮ್ಮ'])

/** Whom of the family does this word name? "தாத்தா" is the father of either parent, so it may be more than one. */
function whoIs(word: string, lang: Lang): Who[] {
  return table[lang].filter((k) => word === k.word || (word.startsWith(k.word) && ENDING[lang].test(word.slice(k.word.length))) || (lang === 'ml-IN' && k.word.endsWith('ൻ') && word.startsWith(stem(k.word) + 'ന'))).map((k) => k.who)
}

/** Everything she said but her cries. */
export function apartFromCries(line: string, lang: Lang): string[] {
  const words = toWords(line)
  const cry = cried(words, lang)
  return words.filter((_, i) => !cry.has(i))
}
/** The words of a line that name somebody of the family. */
export const familyIn = (words: string[], lang: Lang): string[] => words.filter((w) => whoIs(w, lang).length > 0)

/** Is a brother or a sister named here? A big brother who is called "দাদা" is no grown-up. */
export const namesSibling = (line: string, lang: Lang): boolean => toWords(line).some((w) => whoIs(w, lang).some((who) => /brother$|sister$/i.test(who) && !/^(mothers|fathers)/.test(who)))

/** The first of her family who is somebody else, or nobody, in the translation. */
export function lostKin(line: string, from: Lang, carried: string, to: Lang): string | null {
  const theirs = toWords(carried)
  const hers = toWords(line)
  const cry = cried(hers, from)
  for (const [i, word] of hers.entries()) {
    if (cry.has(i) || ALSO_ELSE.has(word)) continue
    const who = whoIs(word, from)
    if (!who.length) continue
    const may = table[to].filter((k) => who.includes(k.who)).map((k) => stem(k.word))
    // On his side any ending will do, so a right word is never turned down. Only "ಅಜ್ಜಿ", a grandmother, begins with a grandfather.
    if (!theirs.some((w) => may.some((m) => w.startsWith(m) && !(m === 'ಅಜ್ಜ' && w.startsWith('ಅಜ್ಜಿ'))))) return word
  }
  return null
}
