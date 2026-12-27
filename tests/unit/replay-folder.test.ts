import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEMO, walkDemo } from '../../scripts/demo-path.ts'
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
    // One line stays in Hindi for a Tamil reader, because the guard doubts all three translations. The app then says so.
    expect(walked.filter((w) => w.went).length).toBeGreaterThanOrEqual(DEMO.flatMap((d) => d.to).length - 1)
    expect(readdirSync(DIR).filter((f) => !used.has(f)), 'saved and never asked for').toEqual([])
  })
})
