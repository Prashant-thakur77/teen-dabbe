import type { Face, VoiceId } from './types.ts'

/** One Sarvam speaker for each member of the cast, the same for every face and both voices. */
export const CAST: Record<VoiceId, { speaker: string; label: string; gender: 'Male' | 'Female' }> = {
  raja: { speaker: 'ashok_hi_character', label: 'Big', gender: 'Male' },
  billi: { speaker: 'chhavi_hi_kids', label: 'Small', gender: 'Female' },
  dost: { speaker: 'kunal_hi_kids', label: 'Friend', gender: 'Male' },
  daadi: { speaker: 'roopa_hi_narration', label: 'Old', gender: 'Female' },
}

/** Bulbul v4 Flash has no feelings. As a stand-in it gets speed, pitch and loudness only. */
export const PLAIN_MOOD: Record<Face, { pace: number; pitch: number; loudness: number }> = {
  angry: { pace: 1.12, pitch: -0.05, loudness: 1.8 },
  sad: { pace: 0.82, pitch: -0.12, loudness: 0.8 },
  laugh: { pace: 1.1, pitch: 0.15, loudness: 1.3 },
  whisper: { pace: 0.9, pitch: 0.02, loudness: 0.5 },
}
