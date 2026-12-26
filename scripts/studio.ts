// Shared by the scripts that make real sound: reads .env, keeps every reply on disk, and never prints a key or a model id.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { callKey, live, type Reply, type Transport } from '../worker/sarvam.ts'

const root = new URL('../', import.meta.url)
export const at = (path: string): URL => new URL(path, root)

function readEnv(): Record<string, string> {
  if (!existsSync(at('.env'))) return {}
  return Object.fromEntries(
    readFileSync(at('.env'), 'utf8')
      .split('\n')
      .map((l) => /^(\w+)=(.*)$/.exec(l.trim()))
      .filter((m) => m !== null)
      .map((m) => [m[1]!, m[2]!.trim().replace(/^(["'])(.*)\1$/, '$2')]),
  )
}
const env = { ...readEnv(), ...process.env }

export const latestModel = env.EXPRESSIVE_TTS_MODEL ?? ''
export const secret = env.ROUND_SECRET || 'studio'

export const setting = (name: string): string => env[name] ?? ''
/** Values that may never leave this computer in a file. */
export const secrets = (): [string, string][] =>
  ['SARVAM_API_KEY', 'EXPRESSIVE_TTS_MODEL', 'ROUND_SECRET', 'FAMILY_CODE', 'PANEL_KEY', 'JUDGE_CODE']
    .map((name): [string, string] => [name, setting(name)])
    .filter(([, value]) => value.length >= 5)

/** Three calls at a time, well inside every limit. */
function atMost(n: number) {
  let running = 0
  const waiting: (() => void)[] = []
  return async <T>(work: () => Promise<T>): Promise<T> => {
    if (running >= n) await new Promise<void>((go) => waiting.push(go))
    running++
    try {
      return await work()
    } finally {
      running--
      waiting.shift()?.()
    }
  }
}

/**
 * Sarvam, with each good reply saved. A second run of the same script costs nothing and gives the same sound.
 * The same call made twice in one run is a second take, so it gets its own file.
 * `fresh` asks again and replaces what was saved.
 */
export function studio(fresh = false): Transport {
  if (!env.SARVAM_API_KEY) {
    console.error('SARVAM_API_KEY is empty in .env. Create a key at https://indus.sarvam.ai')
    process.exit(1)
  }
  const go = live(env.SARVAM_API_KEY)
  const slot = atMost(3)
  const times = new Map<string, number>()
  mkdirSync(at('.cache/replies/'), { recursive: true })
  return async (call) => {
    const key = await callKey(call, latestModel)
    const nth = (times.get(key) ?? 0) + 1
    times.set(key, nth)
    const file = at(`.cache/replies/${key}-${nth}.json`)
    if (!fresh && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Reply
    const reply = await slot(async () => {
      let got = await go(call)
      // The limits are counted by the minute. Waiting one out is part of a long run, not a failure.
      for (let wait = 0; got.status === 429 && wait < 5; wait++) {
        await new Promise((r) => setTimeout(r, 20_000))
        got = await go(call)
      }
      return got
    })
    if (reply.status === 200) writeFileSync(file, clean(JSON.stringify(reply)))
    return reply
  }
}

/** Nothing we save may name the early-access model. */
export const clean = (text: string): string => (latestModel ? text.replaceAll(latestModel, 'latest') : text)

/** Short reason for a failure, safe to print. */
export const why = (e: unknown): string => {
  const { status, code } = (e ?? {}) as { status?: number; code?: string }
  return status ? `${status} ${clean(String(code ?? ''))}` : clean(e instanceof Error ? e.message : String(e))
}
