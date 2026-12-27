import CLIPS from './play-clips.json' with { type: 'json' }
import { FACES, type Face, type Lang, type VoiceId } from './types.ts'

/** One short line in one language, with a clip for each feeling in which every word was heard. */
export type PlayLine = { lang: Lang; n: number; voice: VoiceId; line: string; files: Partial<Record<Face, string>> }
export const PLAY_LINES = CLIPS as PlayLine[]
export const playFile = (file: string): string => `/sample/play/${file}`

/** What the three lines say. */
export const MEANS: Record<number, string> = { 1: 'The mango is here.', 2: 'Grandma has come home.', 3: 'Look, it is raining.' }

export type Round = { line: PlayLine; face: Face }
export const ROUNDS = 10

export function shuffled<T>(all: readonly T[], random: () => number = Math.random): T[] {
  const out = [...all]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/** Ten rounds: no language comes twice, and each feeling comes two or three times. */
export function deal(random: () => number = Math.random, lines: readonly PlayLine[] = PLAY_LINES): Round[] {
  const langs = shuffled([...new Set(lines.map((l) => l.lang))], random).slice(0, ROUNDS)
  const faces = shuffled(langs.map((_, i) => FACES[i % FACES.length]!), random)
  return langs.map((lang, i) => {
    const face = faces[i]!
    const [line] = shuffled(lines.filter((l) => l.lang === lang && l.files[face]), random)
    if (line) return { line, face }
    // No clip of this feeling in this language. Another feeling of the same language stands in.
    const [other] = shuffled(lines.filter((l) => l.lang === lang), random)
    return { line: other!, face: shuffled(Object.keys(other!.files) as Face[], random)[0]! }
  })
}

/** What the card says about a round of ten. It is a game, so it says nothing about anybody's ears. */
export const verdict = (right: number): string =>
  right === 10 ? 'All ten. You did not need the words.' : right >= 7 ? 'You hardly needed the words.' : right >= 4 ? 'Some of it needs no words.' : 'Tricky without the words. Go again?'

/** Three boxes, four faces each. */
export const WAYS = FACES.length ** 3
