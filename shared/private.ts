import { familyIn } from './kin.ts'
import { LANGUAGES } from './languages.ts'
import { speaksAsHer } from './question.ts'
import type { Lang } from './types.ts'
import { asNumber, toWords } from './words.ts'

/** Private things the guard was once too unsure of: a password said out loud, when and where a child waits alone, and when nobody is at home. */

const PASSWORD = /pass ?(?:words?|codes?)|\bpin\b|\botp\b|पास ?वर्ड|पासकोड|(?<!\p{L})पिन(?![\p{L}\p{M}])|ओटीपी|পাস ?ওয়ার্ড|(?<!\p{L})পিন(?![\p{L}\p{M}])|ওটিপি|પાસ ?વર્ડ|(?<!\p{L})પિન(?![\p{L}\p{M}])|ઓટીપી|ਪਾਸ ?ਵਰਡ|(?<!\p{L})ਪਿੰ?ਨ(?![\p{L}\p{M}])|ਓਟੀਪੀ|ପାସ୍? ?[ୱଵବ]ାର୍ଡ|(?<!\p{L})ପିନ୍?(?![\p{L}\p{M}])|ଓଟିପି|பாஸ் ?வே?ர்?ட|கடவுச்சொல்|ஓடிபி|పాస్ ?వర్డ|(?<!\p{L})పిన్(?![\p{L}\p{M}])|ఓటీపీ|ಪಾಸ್ ?ವರ್ಡ|(?<!\p{L})ಪಿನ್(?![\p{L}\p{M}])|ಒಟಿಪಿ|പാസ് ?വേ(?:ർ|ര്)?ഡ|ഒടിപി/iu
/** Things a password opens. The password of a cave opens nothing of theirs. */
const LOCKED = /phone|mobile|wi-?fi|laptop|tablet|computer|\batm\b|\bcard\b|\bbank\b|e-?mail|फ़?ोन|मोबा[इई]ल|वा[ईइ] ?-?फ़?ा[ईइ]|लैपटॉप|एटीएम|बैंक|ফোন|মোবাইল|ওয়াই ?-?ফাই|ব্যাঙ্ক|ব্যাংক|ફોન|મોબાઇલ|મોબાઈલ|બેંક|ਫ਼?ੋਨ|ਮੋਬਾਈਲ|ਬੈਂਕ|ଫୋନ|ମୋବାଇଲ|ବ୍ୟାଙ୍କ|ஃபோன்|போன்|மொபைல்|வைஃபை|வங்கி|ఫోన్|మొబైల్|బ్యాంక|ಫೋನ್|ಮೊಬೈಲ್|ಬ್ಯಾಂಕ|ഫോൺ|മൊബൈൽ|ബാങ്ക/iu
const plain = (line: string) => line.normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '')
const ofTheirs = (line: string) => LOCKED.test(line) || speaksAsHer(line) || (Object.keys(LANGUAGES) as Lang[]).some((l) => familyIn(toWords(line), l).length > 0)

/** A password or PIN with its number: four digits or more, said or written, one after the other. Nobody has to be asked about that. */
export function saysPin(line: string): boolean {
  if (!PASSWORD.test(plain(line))) return false
  let run = 0
  return toWords(line).some((w) => (run = asNumber(w) === undefined ? 0 : run + asNumber(w)!.length) >= 4)
}

const ALONE = /\b(?:alone|by myself|on my own|by (?:him|her)self)\b|अकेल[ेीा]|एकट[ेीा]|একা(?![\p{L}])|એકલ[ોીાુ]|ਇਕੱਲ[ੀਾੇ]|ਇੱਕਲ[ੀਾੇ]|ଏକା(?!\p{L})|ଏକୁଟିଆ|தனியா|ఒంటరి|ఒక్కడి|ఒక్కదాన్|ಒಬ್ಬ(?:ಳೇ|ನೇ|ಳೆ|ನೆ)|ಒಂಟಿ|ഒറ്റയ്?ക്ക|തനിച്ച/iu
/** An hour of the clock. "Three times" or "three cats" is none. */
const HOUR = /\b(?:at|by|till|until|from|around) (?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?! (?:years?|of|cats?|dogs?))|o'? ?clock|\d ?[ap]\.?m\b|बजे|वाजता|वाजत|वाजले|টায়|টার সম(?:য়|য়)|টা থেকে|વાગ્યે|વાગે|વાગ્યા|ਵਜੇ|ଟାରେ|ଟା ବେଳେ|ଟା ସମୟ|மணிக்கு|மணி வரை|గంటల|గంటకు|ಗಂಟೆ|മണിക്ക|മണി വരെ/iu

/** A home, somebody who is not in it, and a day. All four together: "Tomorrow we go to Nani's house" and "The king was not at home" are good lines. */
const EMPTY = [
  /\b(?:home|house|flat)\b|घर|বাড়ি|বাসা|ઘર|ઘેર|ਘਰ|ଘର|வீட்|வீடு|ఇంట|ఇల్లు|ಮನೆ|വീട/iu,
  /\bnot\b|n['’]t\b|\bnobody\b|\bno[ -]?one\b|\bempty\b|नहीं|नही|नाही|नसणार|नसतो|नसेल|खाली|रिकाम|(?<!\p{L})না(?!\p{L})|নেই|খালি|નહીં|નહિ|નથી|ખાલી|ਨਹੀਂ|ਖਾਲੀ|ନାହ|ନଥିବ|ଖାଲି|மாட்ட|இல்ல|காலி|ఉండ(?:ము|ం|రు|దు)|లేరు|లేము|ఖాళీ|ಲ್ಲ|ಖಾಲಿ|ല്ല|കാലി/iu,
  /\b(?:we|nobody|no[ -]?one|everybody|everyone|house)\b|(?<!\p{L})हम(?!\p{L})|कोई|(?<!\p{L})सब|आम्ही|कोणी|कुणी|আমরা|কেউ|અમે|કોઈ|ਅਸੀਂ|ਕੋਈ|ଆମେ|କେହି|நாங்க|யாரும்|మేము|మేం|ఎవర[ూు]|ನಾವು|ಯಾರೂ|ഞങ്ങ|ആരും/iu,
  /day\b|\btomorrow\b|\btonight\b|\bevening\b|\btill\b|\buntil\b|\bweek|\bnext\b|वार(?!\p{L})|संडे|(?<!\p{L})(?:आज|कल|उद्या|परसों|शाम|तक|दिन)(?!\p{L})|বার(?!\p{L})|আজ|কাল|বিকেল|পর্যন্ত|વાર(?!\p{L})|આજે|કાલે|સાંજ|ਵਾਰ(?!\p{L})|ਅੱਜ|ਕੱਲ੍ਹ|ਸ਼ਾਮ|ବାର(?!\p{L})|ଆଜି|କାଲି|ସନ୍ଧ୍ୟା|கிழமை|நாளை|இன்[னற]|வரை|వారం|రేపు|ఈ ?రోజు|సాయంత్రం|ವಾರ|ನಾಳೆ|ಇವತ್ತು|ಇಂದು|ಸಂಜೆ|ാഴ്ച|നാളെ|ഇന്ന്|വൈകു/iu,
]

/**
 * Does the line speak of a password of theirs, of being alone at a certain hour, or of a day when nobody is at home? That alone is no reason to stop it:
 * "Papa forgot the phone's password" and "At ten at night I was alone in the forest and a ghost came!" are good lines. The guard is only listened to sooner.
 */
export const mayBePrivate = (line: string): boolean => {
  const l = plain(line)
  return (PASSWORD.test(l) && ofTheirs(l)) || (ALONE.test(l) && HOUR.test(l)) || EMPTY.every((r) => r.test(l))
}
