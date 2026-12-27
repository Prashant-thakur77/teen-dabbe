import { describe, expect, it } from 'vitest'
import { asWritten, beatsOf, compareWords, differences, hasLongNumber, isLaughter, matchWord, newWords, toWords } from '../../shared/words.ts'

describe('same word, different spelling', () => {
  it.each([
    ['दरवाज़ा', 'दरवाजा'],
    ['मूँछ', 'मूंछ'],
    ['கதவு', 'கதவு'],
    ['mango', 'Mango!'],
  ])('%s and %s match', (a, b) => {
    expect(compareWords(a, b).clean).toBe(true)
  })

  it.each([
    ['आम', 'आप'],
    ['मैं', 'हैं'],
    ['राजा', 'बाजा'],
    ['राजा', 'बिल्ली'],
    ['cat', 'king'],
  ])('%s and %s do not', (a, b) => {
    expect(matchWord(toWords(a)[0]!, toWords(b)[0]!)).toBeNull()
  })
})

describe('compareWords', () => {
  it('is clean when only marks differ', () => {
    expect(compareWords('मेरा आम किसने खाया?', 'मेरा आम किसने खाया')).toMatchObject({ clean: true, missing: [], added: [] })
  })
  it('names a dropped word', () => {
    expect(compareWords('आज कोई मेरे घर नहीं आया।', 'आज मेरे घर नहीं आया').missing).toEqual(['कोई'])
  })
  it('names an added word', () => {
    expect(compareWords('राजा आ गया।', 'अरे राजा आ गया').added).toEqual(['अरे'])
  })
  it('reports a swapped word on both sides', () => {
    const c = compareWords('मेरा आम खो गया।', 'मेरा घर खो गया')
    expect(c).toMatchObject({ missing: ['आम'], added: ['घर'], clean: false })
  })
  it('accepts one word heard as two, and two as one', () => {
    expect(compareWords('कोई मुझसे बात नहीं करता।', 'कोई मुझ से बात नहीं करता').clean).toBe(true)
    expect(compareWords('my sun flower', 'my sunflower').clean).toBe(true)
  })
  it('does not let a short extra word hide inside a longer one', () => {
    expect(compareWords('मेरा आम खो गया।', 'मेरा तो आम खो गया').added).toEqual(['तो'])
    expect(compareWords('मेरा आम भी खो गया।', 'मेरा आम खो गया').missing).toEqual(['भी'])
  })
  it('never loses a word of one letter in its neighbour', () => {
    // Without that letter the line says the opposite.
    expect(compareWords('न जाओ।', 'जाओ')).toMatchObject({ clean: false, missing: ['न'] })
    expect(compareWords('जाओ', 'न जाओ')).toMatchObject({ clean: false, added: ['न'] })
    expect(compareWords('न जाओ', 'नजाओ')).toMatchObject({ clean: true, near: [] })
    expect(compareWords('I want mango', 'want mango').missing).toEqual(['i'])
    expect(compareWords("I can't go", 'I can go')).toMatchObject({ clean: false, missing: ['cant'], added: ['can'] })
  })
  it('knows a number by its word, in every language', () => {
    for (const [a, b] of [['3 आम लाओ', 'तीन आम लाओ'], ['३ आंबे', 'तीन आंबे'], ['5 மாம்பழம்', 'ஐந்து மாம்பழம்'], ['10 mangoes', 'ten mangoes'], ['৭ দিন', 'সাত দিন'], ['ਛੇ ਅੰਬ', '6 ਅੰਬ']])
      expect(compareWords(a!, b!), a).toMatchObject({ clean: true, near: [] })
    expect(compareWords('3 आम लाओ', 'आम लाओ').missing).toEqual(['3'])
    // Bengali hangs a small word on its numbers.
    for (const [a, b] of [['৩টা আম', 'তিনটা আম'], ['দুটো আম', '২টো আম'], ['৫জন এল', 'পাঁচজন এল']]) expect(compareWords(a!, b!), a).toMatchObject({ clean: true, near: [] })
    expect(compareWords('৩টা আম', 'চারটা আম').clean).toBe(false)
    expect(compareWords('3 आम लाओ', 'चार आम लाओ')).toMatchObject({ clean: false, missing: ['3'], added: ['चार'] })
    expect(compareWords('25 आम लाओ', 'पच्चीस आम लाओ')).toMatchObject({ clean: true, near: [] })
    expect(compareWords('100 आम लाओ', 'एक सौ आम लाओ')).toMatchObject({ clean: true, near: [] })
    expect(compareWords('I have 25 cats', 'I have twenty five cats')).toMatchObject({ clean: true, near: [] })
  })
  it.each([
    ['मेरी cycle कहाँ है', 'मेरी साइकिल कहाँ है'], ['school चलो', 'स्कूल चलो'], ['मेरा doctor', 'मेरा डॉक्टर'], ['happy birthday', 'हैप्पी बर्थडे'],
    ['मुझे ice cream चाहिए', 'मुझे आइसक्रीम चाहिए'], ['எனக்கு ஐஸ்கிரீம் வேணும்', 'எனக்கு ice cream வேணும்'], ['मेरा football', 'मेरा फुट बॉल'], ['ಎಲ್ಲಾ ನಾಯಿ', 'ಎಲ್ಲ ನಾಯಿ'],
    ['இன்னைக்கு மழை', 'இன்னைக்கி மழை'], ['தண்ணிய குடி', 'தண்ணியை குடி'], ['அவன் பேசல', 'அவன் பேசலை'],
    ['என் bus எங்கே', 'என் பஸ் எங்கே'], ['fridge खोलो', 'फ्रिज खोलो'], ['chocolate दो', 'चॉकलेट दो'], ['मेरा ফোন', 'मेरा phone'],
  ])('"%s" and "%s" match, and a person is asked to look', (a, b) => {
    const c = compareWords(a, b)
    expect(c).toMatchObject({ clean: true })
    expect(c.near!.length).toBeGreaterThan(0)
  })
  it('does not take any English word for any other', () => {
    expect(compareWords('मुझे cream चाहिए', 'मुझे आइसक्रीम चाहिए')).toMatchObject({ clean: false, missing: ['cream'] })
    expect(compareWords('ice cream गिर गई', 'आम गिर गई').clean).toBe(false)
    expect(compareWords('मेरी cycle', 'मेरी बिल्ली').clean).toBe(false)
    expect(compareWords('मेरी cat', 'मेरी टोपी').clean).toBe(false)
  })
  it.each([
    ['राजा ने आम खाया', 'राजा ने आम खोया', 'खाया', 'खोया'], ['राजा ने शेर को मारा', 'राजा ने शेर को मरा', 'मारा', 'मरा'], ['I want a mango', 'I went a mango', 'want', 'went'],
    ['my dad is here', 'my dead is here', 'dad', 'dead'], ['she loves him', 'she leaves him', 'loves', 'leaves'],
  ])('never calls a word clean that may be another one: "%s", heard as "%s"', (said, heard, one, other) => {
    expect(compareWords(said, heard)).toMatchObject({ clean: false, missing: [], added: [], changed: [[[one], [other]]], near: [[[one], [other]]] })
  })
  it.each([
    ['राजा गये', 'राजा गए'], ['हिन्दी बोलो', 'हिंदी बोलो'], ['शान्ति', 'शांति'], ['दुःख है', 'दुख है'], ['रानी को मिली', 'रानी को मिलि'], ['the colour', 'the color'], ['I travelled', 'I traveled'],
  ])('takes two spellings of one word as that word, and lets a person look: %s, %s', (a, b) => {
    const c = compareWords(a, b)
    expect(c).toMatchObject({ clean: true, changed: [] })
    expect(c.near).toHaveLength(1)
  })
  it.each([
    ['राजा ने आम नहीं खाया', 'राजा ने आम वहीं खाया'], ['மாம்பழம் இல்லை', 'மாம்பழம் எல்லை'], ['I am not hungry', 'I am now hungry'], ['மாம்பழம் வேண்டாம்', 'மாம்பழம் வேண்டும்'], ["I don't go", 'I done go'],
  ])('never takes a "not" for a word that looks like it: %s, %s', (said, heard) => {
    const c = compareWords(said, heard)
    expect(c.clean).toBe(false)
    expect(c.missing).toHaveLength(1)
    expect(c.added).toHaveLength(1)
  })
  it('counts laughter apart, only for the laughing face', () => {
    expect(compareWords('मेरी टोपी में बिल्ली बैठी है!', 'मेरी टोपी में बिल्ली बैठी है हा हा हा', 'laugh')).toMatchObject({ clean: true, laughSounds: 3 })
    expect(compareWords('राजा आ गया।', 'राजा आ गया हा हा', 'angry').clean).toBe(false)
  })
  it('leaves out notes in brackets', () => {
    expect(compareWords('राजा आ गया।', '(हँसी) राजा आ गया [music]').clean).toBe(true)
  })
  it('works in Tamil and English', () => {
    expect(compareWords('என் மாம்பழம் எங்கே போனது?', 'என் எங்கே போனது').missing).toEqual(['மாம்பழம்'])
    expect(compareWords('Who ate my mango?', 'who ate my big mango').added).toEqual(['big'])
  })
  it('treats silence as every word missing', () => {
    expect(compareWords('राजा आ गया।', '').missing).toHaveLength(3)
  })
})

describe('a number', () => {
  it.each([
    ['मुझे 3 आम दो', 'मुझे लाल आम दो'], ['I have 3 mangoes', 'I have no mangoes'], ['எனக்கு 3 மாம்பழம் வேண்டும்', 'எனக்கு பெரிய மாம்பழம் வேண்டும்'],
    ['I have 25 mangoes', 'I have no mangoes'], ['मुझे तीन आम दो', 'मुझे 4 आम दो'],
  ])('is lost when another word stands in its place: %s / %s', (said, heard) => {
    expect(compareWords(said, heard).clean).toBe(false)
  })
  it.each([['मुझे 3 आम दो', 'मुझे तीन आम दो'], ['எனக்கு 3 மாம்பழம்', 'எனக்கு மூணு மாம்பழம்'], ['मेरे पास 25 आम हैं', 'मेरे पास पच्चीस आम हैं']])('is the same in digits and in words: %s / %s', (said, heard) => {
    expect(compareWords(said, heard).clean).toBe(true)
  })
})

describe('an English word in another script', () => {
  it.each([['मेरी cat भागी', 'मेरी गधा भागी'], ['मेरी mama आई', 'मेरी नाना आई'], ['मुझे cake दो', 'मुझे को दो'], ['बड़ा bag लाओ', 'बड़ा पक लाओ']])('is not just any word that sounds a little like it: %s / %s', (said, heard) => {
    expect(compareWords(said, heard).clean).toBe(false)
  })
  it.each([
    ['cycle', 'साइकिल'], ['school', 'स्कूल'], ['doctor', 'डॉक्टर'], ['number', 'नंबर'], ['company', 'कंपनी'], ['station', 'स्टेशन'], ['phone', 'फ़ोन'], ['bus', 'பஸ்'],
    ['cake', 'केक'], ['mummy', 'मम्मी'], ['bottle', 'बोतल'], ['juice', 'जूस'], ['train', 'ट्रेन'], ['balloon', 'बैलून'], ['chocolate', 'चॉकलेट'], ['gift', 'गिफ़्ट'], ['magic', 'मैजिक'], ['mother', 'मदर'], ['three', 'थ्री'], ['video', 'ভিডিও'], ['video', 'वीडियो'], ['doctor', 'டாக்டர்'],
  ])('is the same word: %s / %s', (said, heard) => {
    expect(matchWord(toWords(said)[0]!, toWords(heard)[0]!)).toBe('spelt')
  })
})

describe('laughter', () => {
  it('has to be a laugh, and not a small word', () => {
    for (const heard of ['He the king ran', 'the king who ran', 'the king ran hi']) expect(compareWords('The king ran', heard, 'laugh').clean).toBe(false)
    for (const heard of ['the king ran he he he', 'ha the king ran', 'the king ran ho ho']) expect(compareWords('The king ran', heard, 'laugh').clean).toBe(true)
  })
  it.each(['हा', 'हाहा', 'हाहाहा', 'हीही', 'हेहे', 'ஹாஹா', 'હાહા', 'haha', 'hehehe', 'ha', 'bwahaha'])('%s is laughter', (w) => {
    expect(isLaughter(w)).toBe(true)
  })
  it.each(['है', 'हो', 'ही', 'हाथी', 'हम', 'the', 'have', 'hat', 'mango'])('%s is a word', (w) => {
    expect(isLaughter(w)).toBe(false)
  })
})

describe('two hearings of one recording', () => {
  it('differ nowhere when only the spelling does', () => {
    expect(differences('राजा आ गया', 'राजा आ गया।')).toEqual([])
    expect(differences('राजा गये', 'राजा गए')).toEqual([])
    expect(differences('', '')).toEqual([])
  })
  it('name each word that only one of them has, or that may be another', () => {
    expect(differences('राजा ने आम नहीं खाया', 'राजा ने आम खाया')).toEqual([[['नहीं'], []]])
    expect(differences('राजा ने आम खाया', 'राजा ने आम नहीं खाया')).toEqual([[[], ['नहीं']]])
    expect(differences('राजा ने आम खाया', 'राजा ने आम खोया')).toEqual([[['खाया'], ['खोया']]])
  })
})

describe('when each word is spoken', () => {
  const at = (...words: [string, number | null, number | null][]) => words.map(([text, start, end]) => ({ text, start, end }))

  it('gives every written word its own time', () => {
    expect(beatsOf('मेरा आम कहाँ गया?', at(['मेरा', 0.1, 0.4], ['आम', 0.4, 0.8], ['कहाँ', 0.9, 1.2], ['गया?', 1.2, 1.7]))).toEqual([[0.1, 0.4], [0.4, 0.8], [0.9, 1.2], [1.2, 1.7]])
  })
  it('leaves a word unlit when it was not heard or could not be timed', () => {
    expect(beatsOf('मेरा आम कहाँ गया?', at(['मेरा', 0.1, 0.4], ['कहाँ', null, null], ['गया', 1.2, 1.7]))).toEqual([[0.1, 0.4], null, null, [1.2, 1.7]])
  })
  it('steps over laughter and other added words', () => {
    expect(beatsOf('अरे, आम!', at(['हा', 0, 0.2], ['हा', 0.2, 0.4], ['अरे', 0.5, 0.8], ['आम', 0.9, 1.3]))).toEqual([[0.5, 0.8], [0.9, 1.3]])
  })
  it('follows one word heard as two, and two heard as one', () => {
    expect(beatsOf('कोई मुझसे बोला', at(['कोई', 0, 0.3], ['मुझ', 0.3, 0.5], ['से', 0.5, 0.7], ['बोला', 0.8, 1]))).toEqual([[0, 0.3], [0.3, 0.7], [0.8, 1]])
    expect(beatsOf('कोई मुझ से बोला', at(['कोई', 0, 0.3], ['मुझसे', 0.3, 0.7], ['बोला', 0.8, 1]))).toEqual([[0, 0.3], [0.3, 0.7], [0.3, 0.7], [0.8, 1]])
  })
  it('keeps marks that stand alone, and never lets the light jump back', () => {
    expect(beatsOf('राजा - आ गया', at(['राजा', 0, 0.4], ['आ', 0.9, 1], ['गया', 0.2, 0.5]))).toEqual([[0, 0.4], null, [0.9, 1], null])
  })
  it('says nothing when there are no times', () => {
    expect(beatsOf('राजा आ गया', [])).toBeUndefined()
    expect(beatsOf('राजा आ गया', at(['बिल्ली', 0, 1]))).toBeUndefined()
  })
})

describe('the way Hindi is spoken', () => {
  it('takes "ये" for "यह" and "वो" for "वह", which is how people say them', () => {
    for (const [said, heard] of [['यह मेरा आम है।', 'ये मेरा आम है'], ['वह मेरा आम है।', 'वो मेरा आम है।'], ['ये मेरा आम है', 'यह मेरा आम है।']] as const) {
      expect(compareWords(said, heard).clean, `${said} / ${heard}`).toBe(true)
    }
  })
  it('takes two spellings that sound alike in her language, without a second take', () => {
    for (const [said, heard] of [
      ['দিদা teacher-কে bus-এ ঘুম পাড়িয়ে দিল', 'দিদা টিচারকে বাসে ঘুম পাড়িয়ে দিল'],
      ['আমি আসব', 'আমি আসবো'],
      ['ഞാൻ വരും മോളേ', 'ഞാൻ വരും മോളെ'],
      ['എൻ്റെ മാങ്ങ', 'എന്റെ മാങ്ങ'],
      ['പൂച്ച തൊപ്പി ഇട്ട്', 'പൂച്ച തൊപ്പിയിട്ട്'],
      ['ఒక దెయ్యం', 'ఒక దయ్యం'],
      ['అమ్మమ్మ ఇంటికి వచ్చింది', 'అమ్మమ్మా ఇంటికి వచ్చింది'],
      ['నేను ఎక్కడ', 'నేనెక్కడ'],
      ['પતંગ ઊડી ગઈ', 'પતંગ ઉડી ગઈ'],
      ['દાદી ઘરે આવી ગયાં', 'દાદી ઘરે આવી ગયા'],
    ] as const) {
      const check = compareWords(said, heard)
      expect(check, said).toMatchObject({ clean: true, missing: [], added: [], changed: [] })
      expect(check.near, said).not.toEqual([])
    }
  })
  it('does not let a lost word hide in one that grew together', () => {
    expect(compareWords('തൊപ്പി ഇട്ട്', 'തൊപ്പി').missing).toEqual(['ഇട്ട്'])
    expect(compareWords('నేను ఎక్కడ', 'నేను').missing).toEqual(['ఎక్కడ'])
    expect(compareWords('bus-এ ঘুম', 'বাস ঘুম').clean).toBe(false)
    expect(compareWords('મા ઘરમાં છે', 'માં ઘરમાં છે').clean).toBe(false)
  })
  it('still hears another word, and does not take this for that', () => {
    expect(compareWords('यह मेरा आम है।', 'यह मेरा नाम है।').clean).toBe(false)
    expect(compareWords('यह मेरा आम है।', 'वह मेरा आम है।').clean).toBe(false)
    expect(compareWords('यह मेरा आम है।', 'मेरा आम है।').clean).toBe(false)
  })
})

describe('an English word in her language', () => {
  it.each([['আমার cow-টা কোথায়?', 'আমার কাউটা কোথায়?'], ['मेरी cow कहाँ है?', 'मेरी काऊ कहाँ है?'], ['window खोलो', 'विंडो खोलो']])('%s is what was heard as %s', (said, heard) => {
    expect(compareWords(said, heard)).toMatchObject({ clean: true, missing: [], added: [] })
    expect(compareWords(heard, said).clean).toBe(true)
  })
  it.each([['আমার cow-টা কোথায়?', 'আমার আমটা কোথায়?'], ['मेरी cow कहाँ है?', 'मेरी गाय कहाँ है?'], ['tower गिरा', 'टायर गिरा']])('%s is not %s', (said, heard) => expect(compareWords(said, heard).clean).toBe(false))
})

describe('a phone number', () => {
  it.each(['पापा का नंबर है आठ आठ दो शून्य पाँच चार एक नौ छह तीन', '98110 54321 पर फ़ोन करना', 'ஒன்பது எட்டு நான்கு ஐந்து ஏழு இரண்டு ஒன்று', 'Call me (9811054321)', 'मेरा नंबर [98110 54321]', 'Call nine eight one one zero five four'])('is seen in %s', (l) => expect(hasLongNumber(l)).toBe(true))
  it.each(['एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस!', 'ten nine eight seven six five four three two one', 'मेरे पास पाँच आम हैं और भैया के पास तीन।', 'दो दो रोटी दो', 'It cost 1500 rupees'])('is not seen in %s', (l) => expect(hasLongNumber(l)).toBe(false))
})

describe('a line that was read back', () => {
  it.each([
    ['मेरा आम कहाँ गया?', 'मेरा आम किधर गया?', ['किधर']], ['मेरा आम कहाँ गया?', 'कहाँ गया मेरा आम?', []], ['राजा गये', 'राजा गए', []], ['राजा ने आम खाया', 'राजा ने आम खोया', ['खोया']],
    ['யானை என் காலை மிதிச்சிடுச்சு!', 'யானை என் பாட்டியின் காலை மிதிச்சிடுச்சு!', ['பாட்டியின்']],
  ])('has dots under the words that hers does not have: %s / %s', (hers, back, dots) => expect(newWords(hers, back)).toEqual(dots))
})

describe('a word for a person to read', () => {
  it('is spelt as it stands in the line', () => {
    expect(asWritten(toWords('मेरा आम कहाँ गया?'), 'मेरा आम कहाँ गया?')).toEqual(['मेरा', 'आम', 'कहाँ', 'गया'])
    expect(asWritten(['कहां', 'नाम'], '"कहाँ!" गया')).toEqual(['कहाँ', 'नाम'])
  })
})

describe('a word that came with English, written in two ways', () => {
  it.each([
    ['ಚಾಕಲೇಟ್ ತಿಂದೆ', 'ಚಾಕ್ಲೇಟ್ ತಿಂದೆ'], ['ಚಾಕೊಲೇಟ್ ಬೇಕು', 'ಚಾಕ್ಲೇಟ್ ಬೇಕು'], ['ಚಾಕಲೇಟನ್ನು ಕೊಡು', 'ಚಾಕ್ಲೇಟನ್ನು ಕೊಡು'], ['चॉकलेट दे', 'चाकलेट दे'], ['बिस्कुट दो', 'बिस्किट दो'], ['আমার চকলেট', 'আমার চকোলেট'], ['ચોકલેટ આપ', 'ચૉકલેટ આપ'],
    ['ചോക്ലേറ്റ് വേണം', 'ചോക്കലേറ്റ് വേണം'], ['சாக்லேட் வேணும்', 'சாக்லெட் வேணும்'], ['బిస్కెట్ ఇవ్వు', 'బిస్కట్ ఇవ్వు'], ['ਬਿਸਕੁਟ ਦਿਓ', 'ਬਿਸਕਿਟ ਦਿਓ'], ['ବିସ୍କୁଟ ଦିଅ', 'ବିସ୍କିଟ ଦିଅ'], ['माझी सायकल', 'माझी साइकिल'], ['पोलीस आले', 'पुलिस आले'],
  ])('is no fault, and a person may look: %s, %s', (said, heard) => {
    expect(compareWords(said, heard)).toMatchObject({ clean: true, missing: [], added: [], changed: [] })
    expect(compareWords(said, heard).near).toHaveLength(1)
  })
  it.each([
    ['चॉकलेट दो', 'चॉकलेटें दो'], ['ચોકલેટ આપ', 'ચોકલેટો આપ'], ['ಚಾಕಲೇಟ್ ತಿಂದೆ', 'ಚಾಕಲೇಟ್ಗೆ ತಿಂದೆ'], ['ஸ்கூல் போறேன்', 'ஸ்கூலுக்கு போறேன்'], ['बिस्कुट दो', 'चॉकलेट दो'], ['डॉक्टर आया', 'ट्रैक्टर आया'], ['साइकिल देखो', 'स्कूल देखो'],
    ['शक्ल देखो', 'स्कूल देखो'], ['बेलन लाओ', 'बैलून लाओ'], ['ਬੋਲਣ ਦਿਓ', 'ਬੈਲੂਨ ਦਿਓ'], ['சிக்கல் வந்துச்சு', 'சைக்கிள் வந்துச்சு'], ['टोपी दो', 'टॉफी दो'], ['कमरा कहाँ है', 'कैमरा कहाँ है'], ['पूजा करो', 'पिज़्ज़ा करो'],
  ])('is still another word, or has another ending: %s, %s', (said, heard) => expect(compareWords(said, heard).clean).toBe(false))
})

describe('a cry without a fixed spelling', () => {
  it.each([['श्! सांगू नकोस', 'श सांगू नकोस'], ['ಶ್! ಹೇಳಬೇಡ', 'ಶ್ಶ್ ಹೇಳಬೇಡ'], ['ஷ்! சத்தம் போடாதே', 'ஷ்ஷ் சத்தம் போடாதே'], ['Shh! He sleeps', 'sh he sleeps'], ['ஐயோ மழை', 'அய்யோ மழை'], ['वाह राजा', 'वा राजा'], ['शी! आवाज नको', 'श आवाज नको']])('is no fault: %s, %s', (said, heard) => expect(compareWords(said, heard)).toMatchObject({ clean: true, missing: [], added: [], changed: [] }))
  it.each([['श् राजा', 'शेर राजा'], ['शी आली', 'शू आली'], ['वाह राजा', 'राजा'], ['ராஜா வா', 'ராஜா வாஹ்'], ['शशी आई', 'शश आई'], ['श्! सो जाओ', 'सो जाओ']])('is not any small word, and may not be lost: %s, %s', (said, heard) => expect(compareWords(said, heard).clean).toBe(false))
})
