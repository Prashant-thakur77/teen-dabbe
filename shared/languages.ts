import type { Lang } from './types.ts'

export type Language = {
  /** Name in its own script. */
  own: string
  english: string
  /** Set only after a native speaker has read the page and heard the voice. */
  checkedOn: string | null
}

export const LANGUAGES: Record<Lang, Language> = {
  'hi-IN': { own: 'हिन्दी', english: 'Hindi', checkedOn: null },
  'en-IN': { own: 'English', english: 'English', checkedOn: null },
  'bn-IN': { own: 'বাংলা', english: 'Bengali', checkedOn: null },
  'gu-IN': { own: 'ગુજરાતી', english: 'Gujarati', checkedOn: null },
  'kn-IN': { own: 'ಕನ್ನಡ', english: 'Kannada', checkedOn: null },
  'ml-IN': { own: 'മലയാളം', english: 'Malayalam', checkedOn: null },
  'mr-IN': { own: 'मराठी', english: 'Marathi', checkedOn: null },
  'od-IN': { own: 'ଓଡ଼ିଆ', english: 'Odia', checkedOn: null },
  'pa-IN': { own: 'ਪੰਜਾਬੀ', english: 'Punjabi', checkedOn: null },
  'ta-IN': { own: 'தமிழ்', english: 'Tamil', checkedOn: null },
  'te-IN': { own: 'తెలుగు', english: 'Telugu', checkedOn: null },
}

/** Sarvam writes Odia as `od`. Browsers and screen readers know it as `or`. */
export const webLang = (l: Lang): string => (l === 'od-IN' ? 'or-IN' : l)
