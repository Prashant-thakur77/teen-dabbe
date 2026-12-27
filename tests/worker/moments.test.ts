import { exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOMENTS } from '../../shared/moments.ts'
import { reopen } from '../../worker/natak.ts'
import { fakeSarvam, type Seen } from './fake-sarvam.ts'

const from = { 'cf-connecting-ip': '10.9.0.1' }
const json = (path: string, body: unknown) => new Request(`https://td.test${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...from }, body: JSON.stringify(body) })
const form = (path: string, parts: Record<string, string | File>) => {
  const body = new FormData()
  for (const [k, v] of Object.entries(parts)) body.append(k, v)
  return new Request(`https://td.test${path}`, { method: 'POST', headers: from, body })
}
const king = { line: 'मेरा आम कहाँ गया?', lang: 'hi-IN', face: 'angry', voice: 'raja' }

const DO: Record<string, () => Request> = {
  hear: () => form('/api/hear', { audio: new File([new Uint8Array([1, 2, 3, 4])], 'a.webm', { type: 'audio/webm;codecs=opus' }), lang: 'hi-IN', seconds: '1.5', whose: 'grown-up' }),
  letters: () => json('/api/letters', { line: 'mera aam', lang: 'hi-IN' }),
  perform: () => json('/api/perform', king),
  carry: () => json('/api/carry', { ...king, to: 'ta-IN' }),
  ask: () => json('/api/ask', { story: [{ line: 'राजा का आम गुम हो गया', face: 'angry' }], lang: 'hi-IN', last: false }),
  note: () => form('/api/note', { audio: new File([new Uint8Array([1, 2, 3, 4])], 'a.webm', { type: 'audio/webm;codecs=opus' }), to: 'ta-IN' }),
  paper: () => form('/api/paper', { lang: 'hi-IN', 'line-1.png': new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, ...new Uint8Array(60)])], 'x.png', { type: 'image/png' }) }),
}

/** Which product a call went to. Asking how a paper job is doing is not a call of its own. */
function product({ path, json: j }: Seen): string | null {
  if (path === '/speech-to-text') return 'saaras'
  if (path === '/text-to-speech') return j!.model === 'bulbul:v4-flash' ? 'flash' : 'latest'
  if (path === '/v2/dictate') return 'dictate'
  if (path === '/translate') return String(j!.model).startsWith('mayura') ? 'mayura' : 'translate'
  if (path === '/transliterate') return 'letters'
  if (path === '/v2/systemone') return 'prism'
  if (path === '/v2/chat/completions') return 'llm'
  return path.endsWith('/parse') ? 'docs' : null
}

beforeEach(() => reopen())
afterEach(() => vi.unstubAllGlobals())

describe('the list of calls on the page for builders', () => {
  it.each(MOMENTS)('$when: makes these calls and no others', async ({ id, calls }) => {
    const s = fakeSarvam(({ path }) =>
      path === '/transliterate' ? { body: { transliterated_text: 'मेरा आम' } }
      : path === '/v2/dictate' ? { body: { text: 'बुधवार को फ़ोन करना।', language_code: 'hi-IN', output: { text: 'புதன்கிழமை போன் பண்ணுங்க.', degraded: null } } }
      : path.endsWith('/parse') ? { body: { job_id: 'j', status: 'pending' } }
      : path.endsWith('/status') ? { body: { status: 'completed' } }
      : path.endsWith('/results') ? { body: { documents: [] } }
      : undefined)
    const res = await exports.default.fetch(DO[id]!())
    expect(res.status, await res.clone().text()).toBe(200)
    expect(s.calls.map(product).filter(Boolean).sort()).toEqual(calls.flatMap((c) => Array<string>(c.times ?? 1).fill(c.to)).sort())
  })
})
