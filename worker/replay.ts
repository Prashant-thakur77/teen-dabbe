import type { Env } from './env.ts'
import { Say } from './errors.ts'
import { callKey, type Reply, type Transport } from './sarvam.ts'

/**
 * Answers from replies saved earlier, for running the whole app without a key. It never makes a live call:
 * a line that was not saved gets a clear message instead.
 */
export function replay(assets: NonNullable<Env['ASSETS']>, latestModel: string): Transport {
  return async (call) => {
    const name = await callKey(call, latestModel)
    // The host is not used, but the development server turns away names it does not know.
    const res = await assets.fetch(`https://localhost/replay/${name}.json`)
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) {
      throw new Say('bad_input', 'Replay mode knows only the sample lines.')
    }
    return (await res.json()) as Reply
  }
}
