import { DRAWINGS, MOUTHS } from './drawings.ts'
import { HOME, NEUTRAL } from './lines.ts'
import { NANI, NANI_MOUTH } from './nani.ts'
import { LANGS, type Drawing, type Lang, type Point, type VoiceId } from './types.ts'

/** The voices page. One everyday line for each voice, which fits any feeling. None of them is in the counted ear game. */
export type BoardLine = { id: string; voice: VoiceId; line: string; english: string }
export const BOARD: BoardLine[] = [
  { id: 'n1', voice: 'raja', line: NEUTRAL[0]!.line, english: NEUTRAL[0]!.english },
  { id: 'b2', voice: 'billi', line: 'मैं यहाँ हूँ।', english: 'I am here.' },
  { id: 'b3', voice: 'dost', line: 'खाना बन गया।', english: 'The food is ready.' },
  { id: 'b4', voice: 'daadi', line: 'चलो, घर चलें।', english: 'Come, let us go home.' },
]

const KING = HOME[0]!
/** The king's question in every language. Written by us, so no translator is needed for it. */
const ASKED: Record<Lang, string> = {
  'hi-IN': KING.line,
  'en-IN': KING.english,
  'ta-IN': KING.tamil,
  'bn-IN': 'আমার আম কোথায় গেল?',
  'gu-IN': 'મારી કેરી ક્યાં ગઈ?',
  'kn-IN': 'ನನ್ನ ಮಾವಿನ ಹಣ್ಣು ಎಲ್ಲಿ ಹೋಯ್ತು?',
  'ml-IN': 'എന്റെ മാമ്പഴം എവിടെ പോയി?',
  'mr-IN': 'माझा आंबा कुठे गेला?',
  'od-IN': 'ମୋ ଆମ୍ବ କୁଆଡ଼େ ଗଲା?',
  'pa-IN': 'ਮੇਰਾ ਅੰਬ ਕਿੱਥੇ ਗਿਆ?',
  'te-IN': 'నా మామిడిపండు ఎక్కడికి పోయింది?',
}
/** The first three are clips of the sample story already. */
const ALREADY: Partial<Record<Lang, string>> = { 'hi-IN': 'h1', 'en-IN': 'h1-en', 'ta-IN': 'h1-ta' }
export const MANGO: { id: string; lang: Lang; line: string }[] = LANGS.map((lang) => ({ id: ALREADY[lang] ?? `m-${lang.slice(0, 2)}`, lang, line: ASKED[lang] }))
export const NEW_IN_MANGO = MANGO.filter((m) => !ALREADY[m.lang])
export const MANGO_AS = { face: KING.face, voice: KING.voice }

/** Who stands on the page for each voice. The old one has no part in the sample story, so Mithi's grandmother speaks with it. */
export const STANDS: Record<VoiceId, { name: string; drawing: Drawing; mouth: Point }> = {
  raja: { name: 'The king', drawing: DRAWINGS.king, mouth: MOUTHS.king },
  billi: { name: 'The cat', drawing: DRAWINGS.cat, mouth: MOUTHS.cat },
  dost: { name: 'The elephant', drawing: DRAWINGS.elephant, mouth: MOUTHS.elephant },
  daadi: { name: 'Nani', drawing: NANI, mouth: NANI_MOUTH },
}
