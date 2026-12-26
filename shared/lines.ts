import { DRAWINGS, withMango, type Figure } from './drawings.ts'
import type { Drawing, Face, VoiceId } from './types.ts'

export type TestLine = { id: string; face: Face; voice: VoiceId; line: string; english: string }

/** A stored clip must load fast on a slow line. */
export const MOST_CLIP_BYTES = 160_000

type HomeLine = TestLine & { figure: Figure; drawing: Drawing; tamil: string }
/** The sample story on the home page. Written in three languages by us, so no translator is needed for it. */
export const HOME: HomeLine[] = [
  { id: 'h1', figure: 'king', drawing: DRAWINGS.king, face: 'angry', voice: 'raja', line: 'मेरा आम कहाँ गया?', english: 'Where has my mango gone?', tamil: 'என் மாம்பழம் எங்கே போச்சு?' },
  { id: 'h2', figure: 'cat', drawing: DRAWINGS.cat, face: 'whisper', voice: 'billi', line: 'आम तो राजा की टोपी में है।', english: "The mango is in the king's hat.", tamil: 'மாம்பழம் ராஜாவோட தொப்பியில இருக்கு.' },
  { id: 'h3', figure: 'king', drawing: withMango(DRAWINGS.king), face: 'laugh', voice: 'raja', line: 'अरे, आम तो मेरी टोपी में था!', english: 'Oh! It was in my own hat!', tamil: 'அட, மாம்பழம் என் தொப்பியிலேயே இருந்துச்சு!' },
]
/** The languages the sample comic can be read in. */
export const READERS = ['en-IN', 'ta-IN', 'hi-IN'] as const
export type Reader = (typeof READERS)[number]

/** Her grandfather's box. He speaks Tamil and she hears it in Hindi. Not counted. */
export const HOME_FOUR: HomeLine = {
  id: 'h4', figure: 'elephant', drawing: DRAWINGS.elephant, face: 'sad', voice: 'dost', line: 'अब मैं क्या खाऊँ?', english: 'Now what will I eat?', tamil: 'இப்போ நான் என்ன சாப்பிடுவேன்?',
}

/** The first two sample lines as a visitor might type them. Their Hindi letters are saved too, so they work without a key. */
export const IN_ENGLISH_LETTERS = ['mera aam kahan gaya', 'aam to raja ki topi mein hai']

/** What the drawing in the last box of a page asks. It has no feeling of its own, so the face alone decides. */
export const AND_THEN = { voice: 'billi' as VoiceId, line: 'फिर क्या हुआ?', english: 'And then what happened?' }
export const andThenClip = (face: Face): string => `then-${face}`
/** Who stands in the grass at the end of each inner page, and how they ask it. */
export const FOOT_ASKS: Record<'guard' | 'nani' | 'nana' | 'elephant' | 'king', { voice: VoiceId; face: Face; lang: 'hi-IN' | 'ta-IN'; line: string }> = {
  guard: { voice: 'raja', face: 'whisper', lang: 'hi-IN', line: AND_THEN.line },
  nani: { voice: 'daadi', face: 'laugh', lang: 'hi-IN', line: AND_THEN.line },
  nana: { voice: 'dost', face: 'laugh', lang: 'ta-IN', line: 'அப்புறம் என்ன ஆச்சு?' },
  elephant: { voice: 'dost', face: 'sad', lang: 'hi-IN', line: AND_THEN.line },
  king: { voice: 'raja', face: 'angry', lang: 'hi-IN', line: AND_THEN.line },
}

/** The listening test. Each voice says each face once, so a voice gives no hint of the face. */
export const FITTING: TestLine[] = [
  { id: 'a1', face: 'angry', voice: 'raja', line: 'मेरा आम किसने खाया?', english: 'Who ate my mango?' },
  { id: 'a2', face: 'angry', voice: 'billi', line: 'यह मेरी कुर्सी है!', english: 'This is my chair!' },
  { id: 'a3', face: 'angry', voice: 'dost', line: 'दरवाज़ा अभी बंद करो!', english: 'Shut the door right now!' },
  { id: 's1', face: 'sad', voice: 'raja', line: 'मेरा आम खो गया।', english: 'My mango is lost.' },
  { id: 's2', face: 'sad', voice: 'billi', line: 'कोई मुझसे बात नहीं करता।', english: 'Nobody talks to me.' },
  { id: 's3', face: 'sad', voice: 'dost', line: 'आज कोई मेरे घर नहीं आया।', english: 'Nobody came to my house today.' },
  { id: 'l1', face: 'laugh', voice: 'raja', line: 'मेरी टोपी में बिल्ली बैठी है!', english: 'There is a cat in my hat!' },
  { id: 'l2', face: 'laugh', voice: 'billi', line: 'तुम्हारी मूँछ पर आम लगा है!', english: 'There is mango on your moustache!' },
  { id: 'l3', face: 'laugh', voice: 'dost', line: 'हाथी छोटी साइकिल चला रहा है!', english: 'An elephant is riding a tiny bicycle!' },
  { id: 'w1', face: 'whisper', voice: 'raja', line: 'चुप रहो, सब सो रहे हैं।', english: 'Quiet, everyone is asleep.' },
  { id: 'w2', face: 'whisper', voice: 'billi', line: 'आम मैंने पलंग के नीचे छिपाया है।', english: 'I hid the mango under the bed.' },
  { id: 'w3', face: 'whisper', voice: 'dost', line: 'धीरे चलो, कोई सुन लेगा।', english: 'Walk softly, someone will hear.' },
]

/** Words that fit any feeling. Only the voice can give the face away. */
export const NEUTRAL: { id: string; voice: VoiceId; line: string; english: string }[] = [
  { id: 'n1', voice: 'raja', line: 'राजा आ गया।', english: 'The king has come.' },
  { id: 'n2', voice: 'billi', line: 'आम यहाँ है।', english: 'The mango is here.' },
  { id: 'n3', voice: 'dost', line: 'बिल्ली ऊपर बैठी है।', english: 'The cat is sitting up there.' },
  { id: 'n4', voice: 'raja', line: 'दरवाज़ा खुला है।', english: 'The door is open.' },
  { id: 'n5', voice: 'billi', line: 'यह मेरा आम है।', english: 'This is my mango.' },
  { id: 'n6', voice: 'dost', line: 'सब लोग बाहर हैं।', english: 'Everyone is outside.' },
  { id: 'n7', voice: 'raja', line: 'बारिश हो रही है।', english: 'It is raining.' },
  { id: 'n8', voice: 'billi', line: 'कल मेला है।', english: 'The fair is tomorrow.' },
]

const FACE_ORDER: Face[] = ['angry', 'sad', 'laugh', 'whisper']
const VOICE_ORDER: VoiceId[] = ['raja', 'billi', 'dost']

/** Which version of a line the listener in this seat hears. Fixed before the test. */
export function armFor(seat: number, t: Pick<TestLine, 'face' | 'voice'>): 'latest' | 'flat' {
  return (seat + FACE_ORDER.indexOf(t.face) + VOICE_ORDER.indexOf(t.voice)) % 2 === 0 ? 'latest' : 'flat'
}
