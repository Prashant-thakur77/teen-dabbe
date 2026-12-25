import { describe, expect, it, vi } from 'vitest'
import { replay } from '../../worker/replay.ts'
import { callKey, speakLatest, type Call } from '../../worker/sarvam.ts'

const line = '<angry>मेरा आम कहाँ गया?'
const call = (model: string, text = line): Call => ({
  path: '/text-to-speech',
  json: { model, text, language_code: 'hi-IN', speaker: 'ashok_hi_character', output_audio_codec: 'mp3', speech_sample_rate: '24000' },
  timeoutMs: 1,
})

describe('replay mode', () => {
  it('finds a reply saved under any model id, and never calls out', async () => {
    const network = vi.fn()
    vi.stubGlobal('fetch', network)
    const saved = `/replay/${await callKey(call('real:model'), 'real:model')}.json`
    const assets = {
      fetch: async (url: Request | string) =>
        new URL(String(url)).pathname === saved ? Response.json({ status: 200, body: { audios: ['QUFB'] } }) : new Response('<html>', { headers: { 'content-type': 'text/html' } }),
    }
    const t = replay(assets, 'latest')
    expect(await speakLatest(t, 'latest', line, 'hi-IN', 'ashok_hi_character')).toMatchObject({ b64: 'QUFB' })
    await expect(speakLatest(t, 'latest', '<sad>कुछ और।', 'hi-IN', 'ashok_hi_character')).rejects.toThrow('Replay mode knows only the sample lines.')
    expect(network).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
