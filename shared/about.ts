import { apartFromCries, familyIn } from './kin.ts'
import type { Lang } from './types.ts'
import { toWords } from './words.ts'

/** Question words, and small words that stand in any sentence. Two sentences that share only these share nothing. */
const SMALL = new Set(toWords(
  'क्या कौन कहाँ कहां क्यों कैसे किसने किसे किसको कब कितना कितने कितनी कौनसा गया गई गए रहा रही रहे हैं उसने उसका उसकी उसके उसको उससे वहाँ यहाँ फिर और अब अभी बहुत लिए साथ करेगा करेगी करेंगे होगा होगी था थी थे मेरा मेरी मेरे मुझे मैंने ' +
  'कोण कुठे कसं कसा कशी काय कुणी कोणी कशाला केव्हा आहे आहेत होता होती होते आता मग आणि खूप करेल करतील त्याने तिने त्याला तिला त्याचा माझा माझी माझे माझं मला गेला गेली गेलं गेले ' +
  'কোথায় কেন কীভাবে কিভাবে কাকে কখন করবে করছে হবে হয়েছে আছে গেছে গেল এখন তখন তারপর খুব আমার আমাকে আমি তার তাকে ওটা এটা সেটা ' +
  'કોણ કોણે ક્યાં કેમ કેવી કેવું રીતે શું ક્યારે છે હતો હતી હતું ગયો ગઈ ગયું ગયા હવે પછી બહુ કરશે મારો મારી મારું મારા મારે મને તેણે તેને તેનો એણે એને ' +
  'ਕੌਣ ਕਿੱਥੇ ਕਿਉਂ ਕਿਵੇਂ ਕਿਸਨੇ ਕਿਸ ਕਦੋਂ ਗਿਆ ਗਈ ਗਏ ਰਿਹਾ ਰਹੀ ਰਹੇ ਹੁਣ ਫਿਰ ਬਹੁਤ ਕਰੇਗਾ ਕਰੇਗੀ ਮੇਰਾ ਮੇਰੀ ਮੇਰੇ ਮੈਨੂੰ ਉਸਨੇ ਉਸਨੂੰ ' +
  'କିଏ କେଉଁଠି କେଉଁଠାରେ କାହିଁକି କେମିତି କିପରି କାହାକୁ କେବେ କରିବ କରୁଛି ଅଛି ଗଲା ଏବେ ତାପରେ ବହୁତ ମୋର ମୋତେ ତାର ତାକୁ ' +
  'யார் எங்கே எங்க ஏன் எப்படி என்ன எப்போ எப்போது செய்யும் செய்வான் செய்வாள் இப்போ இப்போது அப்புறம் ரொம்ப என்னோட எனக்கு என்னை அது அதை அதன் அவன் அவள் இது இதை இருக்கு ' +
  'ఎవరు ఎక్కడ ఎందుకు ఎలా ఏమి ఏం ఎప్పుడు ఎవరి చేస్తుంది చేస్తాడు చేస్తారు ఉంది ఇప్పుడు తర్వాత చాలా నాకు నన్ను అది దాని దాన్ని అతను ఆమె వాడు ' +
  'ಯಾರು ಎಲ್ಲಿ ಎಲ್ಲಿಗೆ ಯಾಕೆ ಏಕೆ ಹೇಗೆ ಏನು ಯಾವಾಗ ಮಾಡುತ್ತದೆ ಮಾಡುತ್ತಾನೆ ಮಾಡುತ್ತಾಳೆ ಇದೆ ಈಗ ಆಮೇಲೆ ತುಂಬಾ ನನ್ನ ನನಗೆ ನಾನು ಅದು ಅದನ್ನು ಅದರ ಅವನು ಅವಳು ' +
  'ആര് ആരാണ് എവിടെ എന്തിന് എന്തിനാണ് എങ്ങനെ എന്ത് എന്താണ് എപ്പോൾ ചെയ്യും ചെയ്യുന്നു ഉണ്ട് ഇപ്പോൾ പിന്നെ വളരെ എന്റെ എനിക്ക് ഞാൻ അത് അതിനെ അവൻ അവൾ ' +
  'का की के को ने से में पर है हो ही भी तो ये वो यह वह वे एक जब तब कि न ना मैं तू ला चा ची चे च्या ती ते हे हा मी तर पण जा ' +
  'কে কী কি না ও এ যে সে এই ওই তো আর ને ની નો ના નું એ જ તો પણ હું તે આ શુ ਦਾ ਦੀ ਦੇ ਨੂੰ ਨੇ ਤੋਂ ਤੇ ਕੀ ਹੈ ਹਨ ਉਹ ਇਹ ਵੀ ਹੀ ਮੈਂ ਸੀ ਵਿੱਚ ਸੇ ' +
  'ସେ ଏ କି ଯେ ମୋ ତା ଏହି ନୀ ஒரு நான் நீ என் அந்த இந்த ஆ ఆ ఈ ఓ నా నీ మా ఒక నేను ಆ ಈ ಒಂದು ನಾ ಆ ആ ഈ ഒരു ' +
  'is it in on at to of me we he up no so do go an or if us be who whom where why how what when which the and for was were are has had have did does will now then very this that there with from into his her him she its they them you your my mine our kind',
))
const long = (w: string) => [...w].length > 2
const stem = (w: string) => [...w].slice(0, /[a-z]/.test(w) ? 4 : 3).join('')

/** Does the question name somebody or something from this line? A cry such as "oh, mother!" names nobody, and neither does the verb, which stands last in all our languages but English. */
export function isAbout(question: string, line: string, lang: Lang): boolean {
  const words = apartFromCries(line, lang)
  const told = (lang === 'en-IN' || words.length < 2 ? words : words.slice(0, -1)).filter((w) => !SMALL.has(w))
  return toWords(question).some((w) => !SMALL.has(w) && told.some((x) => (x === w && [...w].length > 1) || (long(x) && long(w) && stem(x) === stem(w))))
}

/** "What will mother do?" about a child who only cried "oh, mother!", or somebody else of the family who is not in her story. */
export function bringsFamily(question: string, story: string[], lang: Lang): boolean {
  const told = story.flatMap((line) => apartFromCries(line, lang))
  return familyIn(toWords(question), lang).some((w) => !told.some((x) => x === w || (long(x) && stem(x) === stem(w))))
}
