import type { Face, Lang, VoiceId } from './types.ts'

/** One Sarvam speaker for each member of the cast, the same for every face and both voices. */
export const CAST: Record<VoiceId, { speaker: string; label: string; gender: 'Male' | 'Female' }> = {
  raja: { speaker: 'mahesh_hi_documentary', label: 'Big', gender: 'Male' },
  billi: { speaker: 'chhavi_hi_kids', label: 'Small', gender: 'Female' },
  dost: { speaker: 'mohit_hi_conversational', label: 'Friend', gender: 'Male' },
  daadi: { speaker: 'roopa_hi_narration', label: 'Old', gender: 'Female' },
}

/** Who reads the questions of a page out loud: for each language, a Bulbul v4 Flash voice that was made for it. */
export const PAGE_READER: Record<Lang, string> = {
  'hi-IN': 'roopa_hi_narration',
  'en-IN': 'chandrika_en_stories',
  'bn-IN': 'roopa_bn_conversational',
  'gu-IN': 'pooja_gu_conversational',
  'kn-IN': 'chaitra_kn_narration',
  'ml-IN': 'nimisha_ml_companion',
  'mr-IN': 'mrunal_mr_narration',
  'od-IN': 'subhashree_or_customer',
  'pa-IN': 'harpreet_pa_narration',
  'ta-IN': 'meenakshi_ta_narration',
  'te-IN': 'kavitha_te_narration',
}

/** Bulbul v4 Flash has no feelings. As a stand-in it gets speed, pitch and loudness only. */
export const PLAIN_MOOD: Record<Face, { pace: number; pitch: number; loudness: number }> = {
  angry: { pace: 1.12, pitch: -0.05, loudness: 1.8 },
  sad: { pace: 0.82, pitch: -0.12, loudness: 0.8 },
  laugh: { pace: 1.1, pitch: 0.15, loudness: 1.3 },
  whisper: { pace: 0.9, pitch: 0.02, loudness: 0.5 },
}
