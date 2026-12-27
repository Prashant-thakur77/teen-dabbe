import { exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LIMITS, type Note, type Trace } from '../../shared/types.ts'
import { fakeSarvam } from './fake-sarvam.ts'

let address = 0
const file = (bytes: Uint8Array<ArrayBuffer>, type: string) => new File([bytes], 'note', { type })
const voice = () => file(new Uint8Array([1, 2, 3, 4]), 'audio/webm;codecs=opus')
const say = (audio: File | string = voice(), to = 'ta-IN') => {
  const body = new FormData()
  body.append('audio', audio)
  body.append('to', to)
  return exports.default.fetch(new Request('https://td.test/api/note', { method: 'POST', headers: { 'cf-connecting-ip': `10.9.0.${address}` }, body }))
}
const heard = (over: object = {}) => ({ body: { text: 'बुधवार को फ़ोन करना।', language_code: 'hi-IN', output: { text: 'புதன்கிழமை போன் பண்ணுங்க.', degraded: null }, ...over } })
const read = async (res: Response) => (await res.json()) as Note & { trace: Trace[] }

beforeEach(() => void address++)
afterEach(() => vi.unstubAllGlobals())

describe('a message to go with the link', () => {
  it('is written once in the words of the parent and once in the other language, in one call', async () => {
    const s = fakeSarvam((c) => (c.path === '/v2/dictate' ? heard() : undefined))
    const res = await say()
    expect(res.status).toBe(200)
    expect(await read(res)).toMatchObject({ said: 'बुधवार को फ़ोन करना।', theirs: 'புதன்கிழமை போன் பண்ணுங்க.' })
    const sent = s.to('/v2/dictate')
    expect(sent).toHaveLength(1)
    expect(sent[0]!.form!.get('model')).toBe('dictate-v1')
    expect(sent[0]!.form!.get('output_rules')).toContain('Tamil')
    // A parent may speak another language than the child, so none is claimed.
    expect(sent[0]!.form!.has('language_code')).toBe(false)
    // The voice of a person goes to the one that writes, and to nothing else.
    expect(s.calls.map((c) => c.path).slice(0, 2)).toEqual(['/v2/dictate', '/v2/systemone'])
    expect(s.calls.filter((c) => c.path === '/v2/dictate' || c.path === '/text-to-speech')).toHaveLength(1)
  })

  const chat = (translation: string) => ({ body: { choices: [{ message: { content: JSON.stringify({ translation }) } }] } })
  it('is read back to the parent, who may not know the other language, and only when that can be trusted', async () => {
    fakeSarvam((c) => (c.path === '/v2/dictate' ? heard() : c.path === '/v2/chat/completions' ? chat('बुधवार को फ़ोन कर््ना।') : undefined))
    // A joining sign that was written twice is written once.
    expect((await read(await say())).back).toBe('बुधवार को फ़ोन कर्ना।')
    address++
    let asked = 0
    fakeSarvam((c) => (c.path === '/v2/dictate' ? heard() : c.path === '/v2/chat/completions' ? chat('दादी को सोमवार को फ़ोन करना।') : c.path === '/v2/systemone' && ++asked > 1 ? { body: { answers: { same: { type: 'noul', noul: 0.1 } } } } : undefined))
    const wrong = await read(await say())
    expect(wrong.theirs).toBe('புதன்கிழமை போன் பண்ணுங்க.')
    expect(wrong.back).toBeUndefined()
  })

  it('says what was wrong when the recording cannot be used, and does not ask to try the same again', async () => {
    fakeSarvam((c) => (c.path === '/v2/dictate' ? { status: 422, body: {} } : undefined))
    expect(await (await say()).json()).toMatchObject({ error: { code: 'too_big', retry: false } })
  })

  it('stays in the words of the parent when the guard is in doubt, or away', async () => {
    for (const guard of [{ body: { answers: { same: { type: 'noul', noul: 0.2 } } } }, { status: 500, body: {} }]) {
      address++
      fakeSarvam((c) => (c.path === '/v2/dictate' ? heard() : c.path === '/v2/systemone' ? guard : undefined))
      expect(await read(await say())).toMatchObject({ said: 'बुधवार को फ़ोन करना।', theirs: '' })
    }
  })

  it('needs no guard when both speak the same language, and knows Odia by its other name', async () => {
    const s = fakeSarvam((c) => (c.path === '/v2/dictate' ? heard({ text: 'ବୁଧବାର ଫୋନ୍ କରିବ।', language_code: 'or-IN' }) : undefined))
    expect(await read(await say(voice(), 'od-IN'))).toMatchObject({ said: 'ବୁଧବାର ଫୋନ୍ କରିବ।', theirs: 'ବୁଧବାର ଫୋନ୍ କରିବ।' })
    expect(s.to('/v2/systemone')).toHaveLength(0)
  })

  it('does not use a translation that was not finished, one with a word he cannot read, or one from a language we do not have', async () => {
    for (const over of [{ output: { text: 'புதன்', degraded: 'timeout' } }, { output: { text: 'बुधवार போன் பண்ணுங்க.', degraded: null } }, { output: undefined }, { language_code: 'fr-FR' }]) {
      address++
      fakeSarvam((c) => (c.path === '/v2/dictate' ? heard(over) : undefined))
      expect((await read(await say())).theirs).toBe('')
    }
  })

  it('sends silence nowhere', async () => {
    const s = fakeSarvam()
    const wav = new Uint8Array(44 + 32_000)
    const view = new DataView(wav.buffer)
    const word = (at: number, text: string) => [...text].forEach((c, i) => (wav[at + i] = c.charCodeAt(0)))
    word(0, 'RIFF'); view.setUint32(4, 36 + 32_000, true); word(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true)
    view.setUint16(22, 1, true); view.setUint32(24, 16_000, true); view.setUint32(28, 32_000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
    word(36, 'data'); view.setUint32(40, 32_000, true)
    expect(await read(await say(file(wav, 'audio/wav')))).toMatchObject({ said: '', theirs: '' })
    expect(s.calls).toHaveLength(0)
  })

  it('turns away what is not a recording, and what is too long, before anything is spent', async () => {
    const s = fakeSarvam()
    expect((await say('hello')).status).toBe(400)
    expect((await say(voice(), 'fr-FR')).status).toBe(400)
    expect((await say(file(new Uint8Array([1]), 'text/html'))).status).toBe(400)
    expect((await say(file(new Uint8Array(LIMITS.clipBytes + 1), 'audio/wav'))).status).toBeGreaterThanOrEqual(400)
    expect(s.calls).toHaveLength(0)
  })

  it('says so plainly when the writer is away, and the link still works', async () => {
    fakeSarvam((c) => (c.path === '/v2/dictate' ? { status: 402, body: {} } : undefined))
    const res = await say()
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(await res.json()).toMatchObject({ error: { code: 'voice_off' } })
  })
})
