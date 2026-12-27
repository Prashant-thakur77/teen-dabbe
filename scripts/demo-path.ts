// Everything the app asks Sarvam for when somebody plays with the sample lines and has no key.
// `npm run record` walks it once with a key and saves the answers. A test walks it again on the saved ones.
import { HOME, HOME_FOUR, IN_ENGLISH_LETTERS } from '../shared/lines.ts'
import { FACES, type Lang, type VoiceId } from '../shared/types.ts'
import { mayGoOn } from '../worker/door.ts'
import { dubhashiCarries } from '../worker/dubhashi.ts'
import { natakPerforms, type Stage } from '../worker/natak.ts'
import { transliterate } from '../worker/sarvam.ts'

/** The lines a page without a key offers, and the languages each can be carried into. */
export const DEMO: { line: string; lang: Lang; voice: VoiceId; to: Lang[] }[] = [
  ...[...HOME, HOME_FOUR].map((l) => ({ line: l.line, lang: 'hi-IN' as Lang, voice: l.voice, to: ['ta-IN', 'en-IN'] as Lang[] })),
  { line: HOME_FOUR.tamil, lang: 'ta-IN', voice: HOME_FOUR.voice, to: ['hi-IN'] },
]

export type Walked = { line: string; to: Lang; went: string | null }

export async function walkDemo(stage: Stage, tell: (w: Walked) => void = () => {}): Promise<Walked[]> {
  const walked: Walked[] = []
  for (const { line, lang, voice, to } of DEMO) {
    await mayGoOn(stage.transport, line)
    await Promise.all(FACES.map((face) => natakPerforms(stage, { line, lang, face, voice })))
    for (const his of to) {
      const across = await dubhashiCarries(stage.transport, line, lang, his, voice)
      if (across.guard.passed) await Promise.all(FACES.map((face) => natakPerforms(stage, { line: across.line, lang: his, face, voice })))
      walked.push({ line, to: his, went: across.guard.passed ? across.line : null })
      tell(walked.at(-1)!)
    }
  }
  for (const typed of IN_ENGLISH_LETTERS) await transliterate(stage.transport, typed, 'hi-IN')
  return walked
}
