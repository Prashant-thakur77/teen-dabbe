import type { Lang } from './types.ts'

/** Three, in ten scripts. "Teen" is Hindi for it. `sounds` is how an English reader would say the word. */
export const THREES = [
  { id: 'en', lang: 'en-IN', name: 'English', word: 'Three.', sounds: 'Three' },
  { id: 'hi', lang: 'hi-IN', name: 'Hindi', word: 'तीन।', sounds: 'Teen' },
  { id: 'ta', lang: 'ta-IN', name: 'Tamil', word: 'மூன்று.', sounds: 'Moondru' },
  { id: 'bn', lang: 'bn-IN', name: 'Bengali', word: 'তিন।', sounds: 'Tin' },
  { id: 'te', lang: 'te-IN', name: 'Telugu', word: 'మూడు.', sounds: 'Moodu' },
  { id: 'pa', lang: 'pa-IN', name: 'Punjabi', word: 'ਤਿੰਨ।', sounds: 'Tinn' },
  { id: 'gu', lang: 'gu-IN', name: 'Gujarati', word: 'ત્રણ.', sounds: 'Tran' },
  { id: 'kn', lang: 'kn-IN', name: 'Kannada', word: 'ಮೂರು.', sounds: 'Mooru' },
  { id: 'ml', lang: 'ml-IN', name: 'Malayalam', word: 'മൂന്ന്.', sounds: 'Moonnu' },
  { id: 'od', lang: 'od-IN', name: 'Odia', word: 'ତିନି।', sounds: 'Tini' },
] as const satisfies readonly { id: string; lang: Lang; name: string; word: string; sounds: string }[]
export type Three = (typeof THREES)[number]['id']
export const threeClip = (id: Three) => `three-${id}`

/** The script a box shows after a tap: the next one that no other box is showing. */
export function nextThree(shown: readonly Three[], box: number): Three {
  let i = THREES.findIndex((t) => t.id === shown[box])
  do i = (i + 1) % THREES.length
  while (shown.includes(THREES[i]!.id))
  return THREES[i]!.id
}
