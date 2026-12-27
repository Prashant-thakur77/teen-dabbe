import { describe, expect, it } from 'vitest'
import { soundsCopied } from '../../shared/borrowed.ts'
import { lostKin, namesSibling } from '../../shared/kin.ts'

describe('the people of her family', () => {
  it.each([
    ['दादा जी, मुझे आपकी याद आती है।', 'hi-IN', 'দাদা, তোমার কথা মনে পড়ে।', 'bn-IN', 'दादा'],
    ['दादा जी, मुझे आपकी याद आती है।', 'hi-IN', 'दादा, मला तुमची आठवण येते.', 'mr-IN', 'दादा'],
    ['नानी कहाँ हैं?', 'hi-IN', 'ନାନୀ କେଉଁଠି?', 'od-IN', 'नानी'],
    ['दादा आला', 'mr-IN', 'दादा आए', 'hi-IN', 'दादा'],
    ['दादी आ गईं', 'hi-IN', 'ಅಜ್ಜ ಬಂದರು', 'kn-IN', 'दादी'],
    ['दादा आ गए', 'hi-IN', 'ಅಜ್ಜಿ ಬಂದರು', 'kn-IN', 'दादा'],
    ['அக்கா வந்தாங்க', 'ta-IN', 'My brother came', 'en-IN', 'அக்கா'],
    // Only the cry is let by. The mother who is really there still has to come across.
    ['ও মা! মা কোথায়?', 'bn-IN', 'अरे! कहाँ है?', 'hi-IN', 'মা'],
    ['अरे पापा आ गए', 'hi-IN', 'அட, வந்தாச்சு', 'ta-IN', 'पापा'],
    // The elder one and the younger one have words of their own.
    ['அண்ணா வந்துட்டான்!', 'ta-IN', 'ভাই এসে গেছে!', 'bn-IN', 'அண்ணா'],
    ['మా తమ్ముడు ఏడ్చాడు', 'te-IN', 'என் அண்ணா அழுதான்', 'ta-IN', 'తమ్ముడు'],
    ['అమ్మమ్మా, రా!', 'te-IN', 'அம்மா, வா!', 'ta-IN', 'అమ్మమ్మా'],
  ] as const)('"%s" is somebody else in "%s"', (line, from, carried, to, who) => expect(lostKin(line, from, carried, to)).toBe(who))
  it.each([
    ['दादा जी, आइए', 'hi-IN', 'দাদু, এসো', 'bn-IN'],
    ['दादा जी को दो', 'hi-IN', 'आजोबांना दे', 'mr-IN'],
    ['अच्छा दादा', 'hi-IN', 'ಅಜ್ಜನಿಗೆ', 'kn-IN'],
    ['അച്ഛന്റെ ബക്കറ്റ്', 'ml-IN', 'पापा की बाल्टी', 'hi-IN'],
    ['அண்ணா வந்துட்டான்!', 'ta-IN', 'দাদা এসে গেছে!', 'bn-IN'],
    ['भाई सो गया', 'hi-IN', 'தம்பி தூங்கிட்டான்', 'ta-IN'],
    ['మా తమ్ముడికి ఇవ్వు', 'te-IN', 'मेरे भाई को दो', 'hi-IN'],
    ['ತಮ್ಮ ಮನೆಗೆ ಹೋದರು', 'kn-IN', 'वे अपने घर गए', 'hi-IN'],
    ['मामा आए', 'hi-IN', 'My uncle came', 'en-IN'],
    ['బాతు తన అమ్మను చూసింది', 'te-IN', 'The duck saw its mother', 'en-IN'],
    // A cry calls nobody.
    ['ও মা! বিড়ালটা চশমা খেয়ে ফেলবে না তো?', 'bn-IN', 'अरे बापरे! मांजर चष्मा खाणार तर नाही ना?', 'mr-IN'],
    ['ওরে বাবা! কী ঠান্ডা জল!', 'bn-IN', 'हे भगवान! यह पानी कितना ठंडा है!', 'hi-IN'],
    ['हाय माँ! साँप!', 'hi-IN', 'Oh no! A snake!', 'en-IN'],
    ['अरे बाबा, नको!', 'mr-IN', 'அட, வேண்டாம்!', 'ta-IN'],
    ['ஐயோ அம்மா! பாம்பு!', 'ta-IN', 'അയ്യോ! പാമ്പ്!', 'ml-IN'],
    ['అయ్యో అమ్మా! పాము!', 'te-IN', 'बाप रे! साँप!', 'hi-IN'],
    ['ಅಯ್ಯೋ ಅಮ್ಮಾ! ಹಾವು!', 'kn-IN', 'Oh no! A snake!', 'en-IN'],
    ['Oh brother, not again!', 'en-IN', 'अरे यार, फिर से नहीं!', 'hi-IN'],
    // Rice, a meal, and "there" begin like a sister and a brother.
    ['ಅಕ್ಕಿ ಬೇಕು', 'kn-IN', 'I need rice', 'en-IN'],
    ['అన్నం తిన్నాను', 'te-IN', 'I ate my food', 'en-IN'],
    ['అక్కడ ఉంది', 'te-IN', 'It is there', 'en-IN'],
    ['आईस्क्रीम दे', 'mr-IN', 'Give me ice cream', 'en-IN'],
  ] as const)('"%s" may be "%s"', (line, from, carried, to) => expect(lostKin(line, from, carried, to)).toBeNull())
})

describe('a brother or a sister in a line', () => {
  it('is known by the language: a big brother in Bengali, a grandfather in Hindi', () => {
    expect(namesSibling('দাদা আমাকে চিমটি কেটেছে!', 'bn-IN')).toBe(true)
    expect(namesSibling('दादा ने मुझे डाँटा।', 'hi-IN')).toBe(false)
    expect(namesSibling('My brother pinched me!', 'en-IN')).toBe(true)
    expect(namesSibling('चाचा और मामा आए', 'hi-IN')).toBe(false)
  })
})

describe('words of hers in his letters', () => {
  const his = (...a: [string, string]) => soundsCopied(...a).map((c) => c.his)
  it('are found across alphabets', () => {
    expect(his('मुर्गी नाचने लगी', 'ಮುರ್ಗಿ ನಾಚ್ನೇ ಲಗಿ')).toEqual(['ಮುರ್ಗಿ', 'ನಾಚ್ನೇ', 'ಲಗಿ'])
    expect(his('हाथी नहा रहा है', 'ഹതി കുളിക്കുന്നു')).toEqual(['ഹതി'])
    expect(his('மணி அடிச்சுது', 'मणि बजी')).toEqual(['मणि'])
  })
  it('are not seen in a real translation, nor in a sound that is said twice', () => {
    expect(his('मुर्गी नाचने लगी', 'ಕೋಳಿ ಕುಣಿಯತೊಡಗಿತು')).toEqual([])
    expect(his('ढोल बजा ढम-ढम', 'ಡೊಳ್ಳು ಬಾರಿಸಿತು ಢಮ್-ಢಮ್')).not.toContain('ಢಮ್')
    expect(his('My cow ate grass', 'मेरी काउ ने घास खाई')).toEqual([])
  })
})
