import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEMO, walkDemo, walkQuestions } from '../../scripts/demo-path.ts'
import { callKey, type Reply, type Transport } from '../../worker/sarvam.ts'

const DIR = 'public/replay'

describe('the saved replies', () => {
  it('answer every call the app makes for the sample lines, in all four feelings', async () => {
    const missing: string[] = []
    const used = new Set<string>()
    const saved: Transport = async (call) => {
      const name = `${await callKey(call, 'latest')}.json`
      used.add(name)
      if (existsSync(`${DIR}/${name}`)) return JSON.parse(readFileSync(`${DIR}/${name}`, 'utf8')) as Reply
      missing.push(`${call.path} ${JSON.stringify(call.json ?? call.sound?.fields).slice(0, 120)}`)
      return { status: 404, body: {} }
    }
    // A changed question or prompt changes the name of its reply. Then run: npm run record
    const walked = await walkDemo({ transport: saved, latestModel: 'latest', secret: 'x' }).catch(() => [])
    expect(missing).toEqual([])
    // Every sample line crosses. Where the guard doubts all three translations, the one we wrote by hand steps in.
    expect(walked.filter((w) => w.went)).toHaveLength(DEMO.flatMap((d) => d.to).length)
    // After most pairs of faces there is a question of its own. For the rest the page asks "And then what happened?".
    expect((await walkQuestions({ transport: saved })).filter((q) => q !== null).length).toBeGreaterThanOrEqual(15)
    expect(readdirSync(DIR).filter((f) => !used.has(f)), 'saved and never asked for').toEqual([])
  })
})
