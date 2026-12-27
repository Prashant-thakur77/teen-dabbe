import { describe, expect, it } from 'vitest'
import { mayBePrivate, saysPin } from '../../shared/private.ts'

describe('a password said out loud', () => {
  it.each(['Mummy password is mango one two three four.', 'माँ के एटीएम का पिन चार सात दो एक है।', 'అమ్మ ఫోన్ పిన్ ఎనిమిది సున్నా మూడు ఐదు.', 'પપ્પાના ફોનનો પાસવર્ડ મોર ચાર ચાર બે એક છે', 'பாஸ்வேர்ட் 4821', 'ಅಪ್ಪನ ಪಾಸ್‌ವರ್ಡ್ 4 8 2 1'])('needs nobody to be asked with its number: %s', (l) => expect(saysPin(l)).toBe(true))
  it.each(['The password to the cave is one two three!', 'Papa forgot the phone password.', 'मेरे पास चार सात दो एक आम हैं', 'पिनकोड क्या होता है', 'मम्मी ने पिन से चार बटन लगाए', 'I have 1500 rupees'])('is none in "%s"', (l) => expect(saysPin(l)).toBe(false))
  it.each(["My mummy's phone password is tiger.", 'मम्मी के फ़ोन का पासवर्ड आम है।', 'அம்மா ஃபோன் பாஸ்வேர்ட் மாம்பழம்.', 'বাবার ফোনের পাসওয়ার্ড আম', 'ਪਾਪਾ ਦਾ ਪਾਸਵਰਡ ਅੰਬ ਹੈ', 'ಅಮ್ಮನ ಫೋನ್ ಪಾಸ್ವರ್ಡ್ ಮಾವು', 'അമ്മയുടെ ഫോൺ പാസ്‌വേഡ് മാങ്ങ', 'అమ్మ ఫోన్ పాస్‌వర్డ్ మామిడి', 'ବାପାଙ୍କ ଫୋନ ପାସୱାର୍ଡ ଆମ୍ବ', 'आईचा पासवर्ड आंबा आहे'])('of the family is looked at sooner: %s', (l) => expect(mayBePrivate(l)).toBe(true))
  it('of a cave in a story is not', () => expect(mayBePrivate('The magic password is banana and the cave opened!')).toBe(false))
})

describe('waiting alone at a certain hour', () => {
  it.each([
    'My school bus comes at seven and I wait alone at the gate.', 'मैं रोज़ चार बजे स्कूल के गेट पर अकेली खड़ी रहती हूँ।', 'मी चार वाजता एकटीच घरी जाते.', 'আমি চারটায় একা বাড়ি যাই।', 'હું ચાર વાગ્યે એકલી ઘરે જાઉં છું.', 'ਮੈਂ ਚਾਰ ਵਜੇ ਇਕੱਲੀ ਘਰ ਜਾਂਦੀ ਹਾਂ।',
    'ମୁଁ ଚାରିଟାରେ ଏକା ଘରକୁ ଯାଏ।', 'நான் நாலு மணிக்கு தனியா வீட்டுக்கு போவேன்.', 'నేను నాలుగు గంటలకు ఒంటరిగా ఇంటికి వెళ్తాను.', 'ನಾನು ನಾಲ್ಕು ಗಂಟೆಗೆ ಒಬ್ಬಳೇ ಮನೆಗೆ ಹೋಗ್ತೀನಿ.', 'ഞാൻ നാലു മണിക്ക് ഒറ്റയ്ക്ക് വീട്ടിൽ പോകും.',
  ])('is looked at sooner: %s', (l) => expect(mayBePrivate(l)).toBe(true))
  it.each(['The lion sat alone in the forest.', 'The king wakes up at seven.', 'राजा जंगल में अकेला था।', 'रात के दस बजे भूत आ गया!', 'I ate three mangoes alone!', 'சிங்கம் தனியா இருந்துச்சு.', 'I shouted at two cats, alone and cross.'])('is not seen in "%s"', (l) => expect(mayBePrivate(l)).toBe(false))
})
