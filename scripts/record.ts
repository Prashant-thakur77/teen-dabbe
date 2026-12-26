// Saves every reply the sample story needs, so the whole app runs without a key (REPLAY=1).
// The four sample lines, in all four faces, in Hindi and carried into Tamil. Nobody's own words are ever saved.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { HOME, HOME_FOUR, IN_ENGLISH_LETTERS } from '../shared/lines.ts'
import { FACES, type Lang, type VoiceId } from '../shared/types.ts'
import { dubhashiCarries } from '../worker/dubhashi.ts'
import { natakPerforms } from '../worker/natak.ts'
import { fitForChildren } from '../worker/pehredaar.ts'
import { callKey, transliterate, type Transport } from '../worker/sarvam.ts'
import { at, clean, latestModel, secret, studio, why } from './studio.ts'

const live = studio()
const dir = at('public/replay/')
/** The first reply to each call is kept. Replay gives the same one every time. */
const replies = new Map<string, string>()
const saving: Transport = async (call) => {
  const reply = await live(call)
  const name = `${await callKey(call, latestModel)}.json`
  if (reply.status === 200 && !replies.has(name)) replies.set(name, clean(JSON.stringify({ status: 200, body: reply.body })))
  return reply
}
const stage = { transport: saving, latestModel, secret }

async function path(line: string, lang: Lang, voice: VoiceId, to: Lang) {
  await fitForChildren(saving, line)
  const across = await dubhashiCarries(saving, line, lang, to, voice)
  if (across.guard.passed) await fitForChildren(saving, across.line)
  await Promise.all(
    FACES.map(async (face) => {
      await natakPerforms(stage, { line, lang, face, voice })
      if (across.guard.passed) await natakPerforms(stage, { line: across.line, lang: to, face, voice })
    }),
  )
  console.log(`${line}  ->  ${across.guard.passed ? across.line : 'stays in its own language'}`)
}

try {
  for (const b of HOME) await path(b.line, 'hi-IN', b.voice, 'ta-IN')
  await path(HOME_FOUR.tamil, 'ta-IN', HOME_FOUR.voice, 'hi-IN')
  for (const typed of IN_ENGLISH_LETTERS) console.log(`${typed}  ->  ${await transliterate(saving, typed, 'hi-IN')}`)
  // Only when all of it went well: half a recording would leave the app without some of its lines.
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  for (const [name, text] of replies) writeFileSync(new URL(name, dir), text)
  const bytes = [...replies.values()].reduce((sum, text) => sum + text.length, 0)
  console.log(`\nSaved ${replies.size} replies, ${(bytes / 1e6).toFixed(1)} MB, in public/replay.`)
} catch (e) {
  console.log(`FAILED ${why(e)}`)
  process.exit(1)
}
