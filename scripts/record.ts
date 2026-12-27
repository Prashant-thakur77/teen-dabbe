// Saves every reply the sample story needs, so the whole app runs without a key (REPLAY=1).
// `npm run record -- --add` keeps what is saved and only asks for what is missing.
// The four sample lines, in all four faces, in Hindi and carried into Tamil and English. Nobody's own words are ever saved.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { callKey, type Reply, type Transport } from '../worker/sarvam.ts'
import { walkDemo } from './demo-path.ts'
import { at, clean, latestModel, secret, studio, why } from './studio.ts'

const live = studio()
const dir = at('public/replay/')
const ADD = process.argv.includes('--add')
/** The first reply to each call is kept, and given again when the same call comes back. So this walk is the very one the page without a key takes. */
const replies = new Map<string, Promise<Reply>>()
const saving: Transport = async (call) => {
  const name = `${await callKey(call, latestModel)}.json`
  const saved = new URL(name, dir)
  if (!replies.has(name)) replies.set(name, ADD && existsSync(saved) ? Promise.resolve(JSON.parse(readFileSync(saved, 'utf8')) as Reply) : live(call))
  return replies.get(name)!
}

try {
  await walkDemo({ transport: saving, latestModel, secret }, (w) => console.log(`${w.line}  ->  ${w.went ?? `not into ${w.to}`}`))
  const texts: [name: string, text: string][] = []
  for (const [name, reply] of replies) {
    const { status, body } = await reply
    if (status === 200) texts.push([name, clean(JSON.stringify({ status, body }))])
  }
  // Only when all of it went well: half a recording would leave the app without some of its lines.
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  for (const [name, text] of texts) writeFileSync(new URL(name, dir), text)
  const bytes = texts.reduce((sum, [, text]) => sum + text.length, 0)
  console.log(`\nSaved ${texts.length} replies, ${(bytes / 1e6).toFixed(1)} MB, in public/replay.`)
} catch (e) {
  console.log(`FAILED ${why(e)}`)
  process.exit(1)
}
