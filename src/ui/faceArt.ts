import type { Face } from '../../shared/types.ts'

/** The four faces as lines on a 100 by 100 square, for the page and for the film. */
export const SKIN: Record<Face, string> = { angry: '#ff7a60', sad: '#7db0f2', laugh: '#ffd023', whisper: '#dc9fd8' }
/** The same four by lamplight, dark enough to read cream words on. */
export const DUSK: Record<Face, string> = { angry: '#6e2023', sad: '#1c4178', laugh: '#8a5a00', whisper: '#52305f' }
export const HEAD = 'M50 7c25-2 43 17 43 42 1 26-17 44-43 44C24 94 6 75 7 49 8 24 25 8 50 7z'

type Line = { d: string; kind?: 'dot' | 'mouth' | 'tear' | 'mouth-dots' }
export const FEATURES: Record<Face, Line[]> = {
  angry: [{ d: 'M24 34l20 10M77 33L57 44' }, { d: 'M36 50v.1M65 50v.1', kind: 'dot' }, { d: 'M31 73l8-8 7 7 7-7 7 7 8-7' }],
  sad: [{ d: 'M26 41q8-8 16-7M75 41q-8-8-16-7' }, { d: 'M36 50v.1M65 50v.1', kind: 'dot' }, { d: 'M34 75q16-16 33-1' }, { d: 'M70 56q9 12 1 15-9-2-1-15z', kind: 'tear' }],
  laugh: [{ d: 'M25 45q9-14 19 0M57 45q9-14 19 0' }, { d: 'M27 57q24 5 47 0-3 26-24 26-20-1-23-26z', kind: 'mouth' }],
  whisper: [{ d: 'M27 37q8-6 16-3M59 34q8-3 15 3' }, { d: 'M40 47v.1M70 47v.1', kind: 'dot' }, { d: 'M44 68q5-5 9 0-4 6-9 0z' }, { d: 'M62 68h.1M71 66h.1M80 64h.1', kind: 'mouth-dots' }],
}
