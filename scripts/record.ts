// Saves every reply the sample story needs, so the whole app runs without a key (REPLAY=1).
// The four sample lines, in all four faces, in Hindi and carried into Tamil and English. Nobody's own words are ever saved.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { callKey, type Reply, type Transport } from '../worker/sarvam.ts'
import { walkDemo } from './demo-path.ts'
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

try {
  await walkDemo({ transport: saving, latestModel, secret }, (w) => console.log(`${w.line}  ->  ${w.went ?? `not into ${w.to}`}`))
  // Once more on the saved ones. A second take is the same call as the first, so what was heard in it is never asked for.
  const used = new Set<string>()
  const saved: Transport = async (call) => {
    const name = `${await callKey(call, latestModel)}.json`
    used.add(name)
    return JSON.parse(replies.get(name) ?? '{"status":404}') as Reply
  }
  await walkDemo({ transport: saved, latestModel, secret })
  for (const name of [...replies.keys()]) if (!used.has(name)) replies.delete(name)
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
