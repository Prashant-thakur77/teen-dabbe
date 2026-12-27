import type { Figure } from './drawings.ts'

/** What the printed labels say, in the three scripts of the sample story. */
export const LABELS: Record<Figure, { en: string; hi: string; ta: string }> = {
  king: { en: 'THE KING', hi: 'राजा', ta: 'ராஜா' },
  cat: { en: 'THE CAT', hi: 'बिल्ली', ta: 'பூனை' },
  elephant: { en: 'THE ELEPHANT', hi: 'हाथी', ta: 'யானை' },
}
/** The six trays of the menu, in her language. */
export const TRAYS = {
  '/': 'चेहरा पहचानो',
  '/play': 'खेलो',
  '/how': 'कैसे चलता है',
  '/voices': 'आवाज़ें',
  '/families': 'घरवालों के लिए',
  '/results': 'हमने क्या नापा',
  '/make': 'अपनी बनाओ',
  '/try': 'तीन क़दम',
} as const
/** Single words on the public pages. The label typeface holds these, the names above and the lines in `lines.ts`, and nothing else. */
export const WORDS_HI = ['तीन डब्बे', 'छुओ', 'फिर?', 'गुस्सा', 'उदास', 'हँसी', 'फुसफुसाहट', 'नाना', 'नानी', 'दादी', 'मीठी', '०१२३४५६७८९', 'कान', 'नाटक', 'हुंकारा', 'दुभाषी', 'पहरेदार', 'मुंशी', 'हिन्दी', 'मराठी']
export const WORDS_TA = ['மூன்று பெட்டி', 'அப்புறம்?', 'தாத்தா', '௧௨௩௪', 'தமிழ்']
