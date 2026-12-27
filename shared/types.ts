export const FACES = ['angry', 'sad', 'laugh', 'whisper'] as const
export type Face = (typeof FACES)[number]

export const LANGS = [
  'hi-IN', 'en-IN', 'bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN',
] as const
export type Lang = (typeof LANGS)[number]

export const VOICES = ['raja', 'billi', 'dost', 'daadi'] as const
export type VoiceId = (typeof VOICES)[number]

export type Point = { x: number; y: number }

/** c: crayon index, w: width, p: x,y pairs on a 1000 by 1000 board. */
export type Stroke = { c: number; w: number; p: number[] }

/** `image` is a cut-out from the paper sheet. */
export type Drawing = { strokes: Stroke[]; image?: string }

/** Words on one side against words on the other. */
export type Pair = [string[], string[]]

export type WordCheck = {
  said: string
  heard: string
  missing: string[]
  added: string[]
  /** Words that match but are not written alike, hers and the ear's. A grown-up looks at these. */
  near?: Pair[]
  /** Those among them that may be another word: "खाया" ate, "खोया" lost. */
  changed?: Pair[]
  /** Nothing lost, nothing added, no word that may be another. */
  clean: boolean
  laughSounds: number
}

export type Sound = { mime: string; b64: string }

/** When a word is spoken, in seconds from the start of the clip. `null` when the ear did not find it. */
export type Beat = [from: number, to: number] | null

/** `latest` and `flat` are the two arms of the test. `plain-mood` is the stand-in voice with settings. */
export type Arm = 'latest' | 'flat' | 'plain-mood'

/** One finished performance. `sig` proves the server made it. */
export type Take = {
  line: string
  lang: Lang
  face: Face
  voice: VoiceId
  arm: 'latest' | 'plain-mood'
  clip: Sound
  check: WordCheck
  /** One for each word of the line, in order. Missing when the ear gave no times. */
  beats?: Beat[]
  requestId?: string
  takes: number
  ms: number
  sig: string
}

export type Guard = {
  /** `us`: written by hand for a sample line. `family`: the parent wrote it, or changed it. */
  by: 'sarvam-105b' | 'mayura' | 'sarvam-translate' | 'us' | 'family' | 'none'
  /** From 0 for the same to 1 for something else. Nothing when the guard gave no answer. */
  doubt: number | null
  passed: boolean
}

/** Her line in another language. Without a take, her own language plays. */
export type Carried = { lang: Lang; line: string; guard: Guard; take: Take | null; sig: string }

export type Caption = { line: string; lang: Lang; translated: boolean }

export type Plays = 'performed' | 'own' | 'silent'

export type StoredBox = {
  n: 1 | 2 | 3 | 4
  by: 'child' | 'elder'
  drawing: Drawing
  mouth?: Point
  plays: Plays
  lang: Lang
  /** What is said in a box that plays her own recording. */
  line?: string
  /** The same in the other reader's language. Written by the server, and only when whoever sent the box had seen it. */
  caption?: Caption
  take: Take | null
  carried: Carried | null
  own: Sound | null
}

/** What a guesser may know before the guess. Fields are named one by one, so nothing can slip through. */
export type HiddenBox = {
  n: number
  by: 'child' | 'elder'
  drawing: Drawing
  mouth?: Point
  plays: Plays
  label: 'none' | 'translated' | 'her-words' | 'own-voice'
  /** The latest voice could not take this line. The guess is harder, so the page says it. */
  plainer?: true
  clip: Sound | null
  original?: Sound
  /** Under a real recording, which has no face to guess. */
  caption?: Caption
  /** Only once the looker may know: her own boxes, or after the guess. */
  truth?: { meant: Face; line: string; lang: Lang; beats?: Beat[] }
  guess?: { face: Face; right: boolean }
}
/** `back`: made by the grandparent, so the one who opens the link may be a child. */
export type View = { mine: boolean; childLang: Lang; elderLang: Lang; back: boolean; expires: number; boxes: HiddenBox[]; four: boolean; version: number }

/** One line of "Behind the curtain": who did what, with which product, how long, and the result. */
export type Trace = {
  who: 'Kaan' | 'Natak' | 'Dubhashi' | 'Pehredaar' | 'Hunkara' | 'Munshi'
  product: string
  did: string
  ms: number
  result: string
}

/** One box as Hunkara gets it: the words and the feeling she picked. Never the drawing, never a recording. */
export type Told = { says: string; feeling: Face | null }
/** One question about the story so far, spoken. It never says what happens. */
export type Asked = { line: string; lang: Lang; clip: Sound; beats?: Beat[] }

export type ApiError = { error: { code: ErrorCode; say: string; retry: boolean } }
export type ErrorCode =
  | 'bad_input' | 'too_big' | 'no_speech' | 'not_for_children' | 'too_private' | 'unkind' | 'tell_someone' | 'limit_you' | 'limit_all'
  | 'voice_busy' | 'voice_off' | 'not_found' | 'gone' | 'not_yours' | 'consent_needed' | 'server'

/** What a parent said to go with the comic, and the same in the language of the one who gets it. `theirs` is empty when that is in doubt. `back` is what it says, in `from`, the language the parent spoke. */
export type Note = { said: string; theirs: string; from?: Lang; back?: string }

export const LIMITS = {
  strokes: 400,
  points: 20_000,
  line: 160,
  /** A message that goes with the link. */
  note: 600,
  recordingMs: 15_000,
  clipBytes: 1_500_000,
  comicBytes: 8_000_000,
  imageBytes: 150_000,
} as const

export const isFace = (v: unknown): v is Face => FACES.includes(v as Face)
export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang)
export const isVoice = (v: unknown): v is VoiceId => VOICES.includes(v as VoiceId)
