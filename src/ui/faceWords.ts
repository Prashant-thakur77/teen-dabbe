import type { Face, Lang } from '../../shared/types.ts'

/** The four faces in each language, for a page in English. The pages in these languages have the same words, and a test compares them. */
export const FACE_WORDS: Record<Exclude<Lang, 'en-IN'>, Record<Face, string>> = {
  'hi-IN': { angry: 'गुस्सा', sad: 'उदास', laugh: 'हँसी', whisper: 'फुसफुसाहट' },
  'mr-IN': { angry: 'राग', sad: 'दुःख', laugh: 'हसू', whisper: 'कुजबुज' },
  'bn-IN': { angry: 'রাগ', sad: 'মনখারাপ', laugh: 'হাসি', whisper: 'ফিসফিস' },
  'gu-IN': { angry: 'ગુસ્સો', sad: 'ઉદાસ', laugh: 'હસવું', whisper: 'કાનાફૂસી' },
  'pa-IN': { angry: 'ਗੁੱਸਾ', sad: 'ਉਦਾਸ', laugh: 'ਹਾਸਾ', whisper: 'ਕਾਨਾਫੂਸੀ' },
  'od-IN': { angry: 'ରାଗ', sad: 'ଦୁଃଖ', laugh: 'ହସ', whisper: 'ଫୁସ୍‌ଫାସ୍' },
  'ta-IN': { angry: 'கோபம்', sad: 'சோகம்', laugh: 'சிரிப்பு', whisper: 'கிசுகிசுப்பு' },
  'te-IN': { angry: 'కోపం', sad: 'విచారం', laugh: 'నవ్వు', whisper: 'గుసగుస' },
  'kn-IN': { angry: 'ಕೋಪ', sad: 'ಬೇಸರ', laugh: 'ನಗು', whisper: 'ಪಿಸುಮಾತು' },
  'ml-IN': { angry: 'ദേഷ്യം', sad: 'സങ്കടം', laugh: 'ചിരി', whisper: 'കുശുകുശുപ്പ്' },
}
