import type { Lang, Sound } from '../shared/types.ts'
import { fromBase64, hex, sha256 } from './bytes.ts'

/**
 * The only file that calls Sarvam. Everything goes through a `Transport`, so the same code runs live,
 * from saved replies, and in tests.
 */
const API = 'https://api.sarvam.ai'

export type Call = {
  path: '/speech-to-text' | '/text-to-speech' | '/translate' | '/transliterate' | '/v2/systemone'
  json?: Record<string, unknown>
  /** Sound to be heard. Never used with a speech-making path. */
  sound?: { bytes: Uint8Array<ArrayBuffer>; mime: string; fields: Record<string, string> }
  timeoutMs: number
}
export type Reply = { status: number; body: unknown; retryAfter?: number }
export type Transport = (call: Call) => Promise<Reply>

export class SarvamError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string
  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message)
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

export function live(key: string): Transport {
  return async (call) => {
    const headers: Record<string, string> = { 'api-subscription-key': key }
    let body: BodyInit
    if (call.sound) {
      const form = new FormData()
      const ext = call.sound.mime.split(';')[0]!.split('/')[1]!.replace('mpeg', 'mp3')
      form.append('file', new Blob([call.sound.bytes], { type: call.sound.mime }), `line.${ext}`)
      for (const [k, v] of Object.entries(call.sound.fields)) form.append(k, v)
      body = form
    } else {
      headers['content-type'] = 'application/json'
      body = JSON.stringify(call.json)
    }
    let res: Response
    try {
      res = await fetch(API + call.path, { method: 'POST', headers, body, signal: AbortSignal.timeout(call.timeoutMs) })
    } catch (e) {
      const slow = e instanceof Error && e.name === 'TimeoutError'
      throw new SarvamError(slow ? 504 : 502, slow ? 'timeout' : 'network', slow ? 'Sarvam took too long' : 'Sarvam could not be reached')
    }
    const raw = await res.text()
    let parsed: unknown = raw
    try {
      parsed = JSON.parse(raw)
    } catch {
      // Some gateway errors are plain text.
    }
    const after = Number(res.headers.get('retry-after'))
    return { status: res.status, body: parsed, ...(after > 0 ? { retryAfter: after } : {}) }
  }
}

/** Name under which a reply is saved. The voice's model id is written as `latest`. */
export async function callKey(call: Call, latestModel?: string): Promise<string> {
  const json = call.json && { ...call.json, ...(latestModel && call.json.model === latestModel ? { model: 'latest' } : {}) }
  const sound = call.sound && { fields: call.sound.fields, sha: hex(await sha256(call.sound.bytes)) }
  return hex(await sha256(JSON.stringify([call.path, json ?? null, sound ?? null]))).slice(0, 32)
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const PAUSES = [600, 1600]

async function send(transport: Transport, call: Call): Promise<Record<string, unknown>> {
  for (let attempt = 0; ; attempt++) {
    const reply = await transport(call)
    const body = (reply.body ?? {}) as Record<string, unknown>
    if (reply.status >= 200 && reply.status < 300) return body
    const err = (typeof body.error === 'object' && body.error ? body.error : body) as Record<string, unknown>
    const failure = new SarvamError(
      reply.status,
      String(err.code ?? 'unknown'),
      String(err.message ?? 'Sarvam refused the request'),
      typeof (err.request_id ?? body.request_id) === 'string' ? String(err.request_id ?? body.request_id) : undefined,
    )
    const again = [429, 500, 502, 503].includes(reply.status) && failure.code !== 'seat_budget_exhausted_error'
    if (!again || attempt >= PAUSES.length) throw failure
    if (reply.retryAfter && reply.retryAfter > 5) throw failure
    await wait(reply.retryAfter ? reply.retryAfter * 1000 : PAUSES[attempt]!)
  }
}

export type Heard = { text: string; lang: string | null; langProbability: number | null; requestId?: string }

/** Saaras v4, word for word. `unknown` lets it name the language itself. */
export async function hear(t: Transport, sound: Sound, lang: Lang | 'unknown'): Promise<Heard> {
  const body = await send(t, {
    path: '/speech-to-text',
    sound: {
      bytes: fromBase64(sound.b64),
      mime: sound.mime,
      // No key terms: expected words would bend the answer.
      fields: { model: 'saaras:v4', mode: 'verbatim', language_code: lang },
    },
    timeoutMs: 30_000,
  })
  return {
    text: String(body.transcript ?? ''),
    lang: (body.language_code as string | null | undefined) ?? null,
    langProbability: (body.language_probability as number | null | undefined) ?? null,
    requestId: body.request_id as string | undefined,
  }
}

export type Spoken = Sound & { requestId?: string; warnings: string[] }

async function speak(t: Transport, body: Record<string, unknown>, timeoutMs: number): Promise<Spoken> {
  const reply = await send(t, {
    path: '/text-to-speech',
    json: { ...body, output_audio_codec: 'mp3', speech_sample_rate: '24000' },
    timeoutMs,
  })
  const b64 = (reply.audios as string[] | undefined)?.[0]
  if (!b64) throw new SarvamError(502, 'no_audio', 'Sarvam sent no sound')
  const mime = b64.startsWith('UklGR') ? 'audio/wav' : 'audio/mpeg'
  return { mime, b64, requestId: reply.request_id as string | undefined, warnings: ((reply.warnings as unknown[]) ?? []).map(String) }
}

/** Sarvam's latest TTS model. `text` carries the feeling. */
export const speakLatest = (t: Transport, model: string, text: string, lang: Lang, speaker: string): Promise<Spoken> =>
  speak(t, { model, text, language_code: lang, speaker }, 90_000)

/** Bulbul v4 Flash: the flat arm of the test, and the stand-in once early access has ended. */
export const speakPlain = (
  t: Transport,
  text: string,
  lang: Lang,
  speaker: string,
  mood: { pace?: number; pitch?: number; loudness?: number } = {},
): Promise<Spoken> => speak(t, { model: 'bulbul:v4-flash', text, language_code: lang, speaker, ...mood }, 30_000)

/** Mayura for everyday speech, Sarvam Translate as the second opinion. */
export async function translate(
  t: Transport,
  by: 'mayura' | 'sarvam-translate',
  line: string,
  from: Lang,
  to: Lang,
  gender: 'Male' | 'Female',
): Promise<string> {
  const body = await send(t, {
    path: '/translate',
    json: {
      input: line,
      source_language_code: from,
      target_language_code: to,
      speaker_gender: gender,
      ...(by === 'mayura' ? { model: 'mayura:v1', mode: 'modern-colloquial' } : { model: 'sarvam-translate:v1', mode: 'formal' }),
    },
    timeoutMs: 15_000,
  })
  return String(body.translated_text ?? '').trim()
}

/** Writes Roman Hindi and the like in its own script. */
export async function transliterate(t: Transport, line: string, lang: Lang): Promise<string> {
  const body = await send(t, {
    path: '/transliterate',
    json: { input: line, source_language_code: 'auto', target_language_code: lang },
    timeoutMs: 15_000,
  })
  return String(body.transliterated_text ?? '').trim()
}

export type Question = { type: 'noul'; instructions: string; criteria?: { true: string; false: string } }

/** Sarvam Prism. Returns the probability of yes for each question; a missing answer is `null`. */
export async function decide(t: Transport, state: unknown, questions: Record<string, Question>): Promise<Record<string, number | null>> {
  const body = await send(t, { path: '/v2/systemone', json: { model: 'sarvam-prism', state, questions }, timeoutMs: 20_000 })
  const answers = (body.answers ?? {}) as Record<string, { noul?: unknown } | undefined>
  return Object.fromEntries(
    Object.keys(questions).map((id) => {
      const p = answers[id]?.noul
      return [id, typeof p === 'number' && p >= 0 && p <= 1 ? p : null]
    }),
  )
}
