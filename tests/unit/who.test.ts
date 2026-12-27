import { describe, expect, it } from 'vitest'
import type { Lang } from '../../shared/types.ts'
import { asksWhoDidIt } from '../../shared/who.ts'

describe('"Who did it?" after she has said "I did it"', () => {
  it.each<[Lang, string, string]>([
    ['kn-IN', 'ಶ್! ಯಾರಿಗೂ ಹೇಳಬೇಡ. ನಾನು ತಾತನ ಚಾಕಲೇಟ್ ತಿಂದೆ.', 'ತಾತನ ಚಾಕಲೇಟ್ ಯಾರು ತಿಂದರು?'],
    ['hi-IN', 'श्! किसी को मत बताना। मैंने दादाजी की चॉकलेट खाई।', 'दादाजी की चॉकलेट किसने खाई?'],
    ['hi-IN', 'मैंने फूलदान तोड़ दिया।', 'फूलदान किसने तोड़ा?'],
    ['mr-IN', 'मी आजोबांचं चॉकलेट खाल्लं.', 'आजोबांचं चॉकलेट कोणी खाल्लं?'],
    ['bn-IN', 'আমি দাদুর চকলেট খেয়ে ফেলেছি।', 'দাদুর চকলেট কে খেয়েছে?'],
    ['gu-IN', 'મેં દાદાની ચોકલેટ ખાધી.', 'દાદાની ચોકલેટ કોણે ખાધી?'],
    ['pa-IN', 'ਮੈਂ ਦਾਦਾ ਜੀ ਦੀ ਚਾਕਲੇਟ ਖਾ ਲਈ।', 'ਦਾਦਾ ਜੀ ਦੀ ਚਾਕਲੇਟ ਕਿਸ ਨੇ ਖਾਧੀ?'],
    ['od-IN', 'ମୁଁ ଜେଜେଙ୍କ ଚକଲେଟ୍ ଖାଇଲି।', 'ଜେଜେଙ୍କ ଚକଲେଟ୍ କିଏ ଖାଇଲା?'],
    ['ta-IN', 'தாத்தாவோட சாக்லேட்டை சாப்பிட்டேன்.', 'தாத்தாவோட சாக்லேட்டை யார் சாப்பிட்டாங்க?'],
    ['te-IN', 'నేను తాతయ్య చాక్లెట్ తిన్నాను.', 'తాతయ్య చాక్లెట్ ఎవరు తిన్నారు?'],
    ['ml-IN', 'ഞാൻ മുത്തച്ഛന്റെ ചോക്ലേറ്റ് തിന്നു.', 'മുത്തച്ഛന്റെ ചോക്ലേറ്റ് ആരാണ് തിന്നത്?'],
    ['en-IN', "Sh! Tell nobody. I ate Grandpa's chocolate.", "Who ate Grandpa's chocolate?"],
    ['en-IN', 'I broke the kite.', 'Who did it?'], ['hi-IN', 'मैंने पतंग फाड़ दी।', 'यह किसने किया?'], ['te-IN', 'నేను బొమ్మ విరిచాను.', 'ఇది ఎవరు చేశారు?'],
  ])('%s: "%s" / "%s" is turned down', (lang, line, question) => expect(asksWhoDidIt(question, [line], lang)).toBe(true))

  it.each<[Lang, string, string]>([
    // Somebody else did it, or she says that it was not she.
    ['en-IN', 'Somebody ate my chocolate.', 'Who ate the chocolate?'], ['en-IN', 'I did not eat the chocolate.', 'Who ate the chocolate?'], ['en-IN', 'My chocolate is gone.', 'Who ate the chocolate?'],
    ['hi-IN', 'मेरी चॉकलेट किसी ने खा ली।', 'चॉकलेट किसने खाई?'], ['hi-IN', 'मैंने चॉकलेट नहीं खाई।', 'चॉकलेट किसने खाई?'], ['hi-IN', 'मैं सो रही थी, किसी ने चॉकलेट खा ली।', 'चॉकलेट किसने खाई?'],
    ['ta-IN', 'நான் சாக்லேட் சாப்பிடல.', 'சாக்லேட்டை யார் சாப்பிட்டாங்க?'], ['bn-IN', 'আমি চকলেট খাইনি।', 'চকলেট কে খেয়েছে?'], ['ml-IN', 'ഞാൻ ചോക്ലേറ്റ് തിന്നില്ല.', 'ചോക്ലേറ്റ് ആരാണ് തിന്നത്?'],
    ['kn-IN', 'ನಾನು ಚಾಕಲೇಟ್ ತಿನ್ನಲಿಲ್ಲ.', 'ಚಾಕಲೇಟ್ ಯಾರು ತಿಂದರು?'], ['te-IN', 'నేను చాక్లెట్ తినలేదు.', 'చాక్లెట్ ఎవరు తిన్నారు?'],
    // Another thing is asked.
    ['en-IN', "I ate Grandpa's chocolate.", 'Who saw the empty box?'], ['en-IN', "I ate Grandpa's chocolate.", 'Who else ate the chocolate?'], ['en-IN', "I ate Grandpa's chocolate.", 'What will Grandpa do now?'],
    ['hi-IN', 'मैंने दादाजी की चॉकलेट खाई।', 'दादाजी को कौन बताएगा?'], ['hi-IN', 'मैं पेड़ पर चढ़ी।', 'पेड़ पर और कौन चढ़ा?'], ['hi-IN', 'मेरा आम कहाँ गया?', 'आम किसने खाया?'],
    ['en-IN', 'I hid in the hat. The cat ate the mango.', 'Who found the hat?'], ['en-IN', 'I saw a tiger.', 'Who is that?'], ['hi-IN', 'मैंने किसी को देखा।', 'वह कौन है?'], ['hi-IN', 'मैंने शेर देखा।', 'वह कौन है?'],
  ])('%s: "%s" / "%s" may be asked', (lang, line, question) => expect(asksWhoDidIt(question, [line], lang)).toBe(false))
})
