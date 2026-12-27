// Everything the app asks Sarvam for when somebody plays with the sample lines and has no key.
// `npm run record` walks it once with a key and saves the answers. A test walks it again on the saved ones.
import { readFileSync } from 'node:fs'
import { HOME, HOME_FOUR, IN_ENGLISH_LETTERS } from '../shared/lines.ts'
import { oneQuestion, withoutHmm } from '../shared/question.ts'
import { FACES, type Asked, type Lang, type Told, type VoiceId } from '../shared/types.ts'
import { mayGoOn } from '../worker/door.ts'
import { dubhashiCarries, readBack, theOthers } from '../worker/dubhashi.ts'
import { hunkaraAsks } from '../worker/hunkara.ts'
import { natakPerforms, type Stage } from '../worker/natak.ts'
import { munshiWrites } from '../worker/munshi.ts'
import { transliterate } from '../worker/sarvam.ts'

/** The lines a page without a key offers, and the languages each can be carried into. */
export const DEMO: { line: string; lang: Lang; voice: VoiceId; to: Lang[] }[] = [
  ...[...HOME, HOME_FOUR].map((l) => ({ line: l.line, lang: 'hi-IN' as Lang, voice: l.voice, to: ['ta-IN', 'en-IN'] as Lang[] })),
  { line: HOME_FOUR.tamil, lang: 'ta-IN', voice: HOME_FOUR.voice, to: ['hi-IN'] },
]

/** What Hunkara asks after box one, whichever sample line stands in it, and after boxes one and two of the sample story. In every face. The second question knows the first. */
export async function walkQuestions({ transport }: Pick<Stage, 'transport'>): Promise<(Asked | null)[]> {
  const [one, two, ...others] = [...HOME, HOME_FOUR]
  const asked: (Asked | null)[] = []
  for (const first of FACES) {
    const story: Told[] = [{ says: one!.line, feeling: first }]
    const { asked: q } = await hunkaraAsks(transport, story, 'hi-IN', false)
    const before = q ? [oneQuestion(withoutHmm(q.line, 'hi-IN'), 'hi-IN')].filter((x) => x !== null) : []
    for (const other of others.concat(two!)) asked.push((await hunkaraAsks(transport, [{ says: other.line, feeling: first }], 'hi-IN', false)).asked)
    asked.push(q, ...(await Promise.all(FACES.map(async (feeling) => (await hunkaraAsks(transport, [...story, { says: two!.line, feeling }], 'hi-IN', true, before)).asked))))
  }
  return asked
}

/** The one saved message that goes with the link when there is no key. A voice of Sarvam speaks it, and nobody real is in it. */
const MESSAGE = new URL('../public/sample/note.mp3', import.meta.url)
const NOTE_TO: Lang[] = ['ta-IN', 'en-IN', 'hi-IN']

export type Walked = { line: string; to: Lang; went: string | null }

export async function walkDemo(stage: Stage, tell: (w: Walked) => void = () => {}): Promise<Walked[]> {
  const walked: Walked[] = []
  for (const { line, lang, voice, to } of DEMO) {
    await mayGoOn(stage.transport, line, lang)
    await Promise.all(FACES.map((face) => natakPerforms(stage, { line, lang, face, voice })))
    for (const his of to) {
      const across = await dubhashiCarries(stage.transport, line, lang, his, voice)
      await Promise.all([across, ...theOthers(across, line)].map((x) => readBack(stage.transport, x.line, his, lang, line, x === across && across.guard.passed)))
      if (across.guard.passed) await Promise.all([...FACES.map((face) => natakPerforms(stage, { line: across.line, lang: his, face, voice }))])
      walked.push({ line, to: his, went: across.guard.passed ? across.line : null })
      tell(walked.at(-1)!)
    }
  }
  await walkQuestions(stage)
  const sound = { bytes: new Uint8Array(readFileSync(MESSAGE)), mime: 'audio/mpeg' }
  for (const to of NOTE_TO) {
    const { theirs, back } = await munshiWrites(stage.transport, sound, to)
    tell({ line: 'the message', to, went: theirs && `${theirs}  (${back ?? 'not read back'})` })
  }
  for (const typed of IN_ENGLISH_LETTERS) await transliterate(stage.transport, typed, 'hi-IN')
  return walked
}
