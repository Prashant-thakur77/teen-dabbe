import type { Lang, Sound, Told } from '../shared/types.ts'
import type { Timed } from '../shared/words.ts'
import { fromBase64, hex, sha256 } from './bytes.ts'

/**
 * The only file that calls Sarvam. Everything goes through a `Transport`, so the same code runs live,
 * from saved replies, and in tests.
 */
const API = 'https://api.sarvam.ai'

export type Call = {
  path: '/speech-to-text' | '/v2/dictate' | '/text-to-speech' | '/translate' | '/transliterate' | '/v2/systemone' | '/v2/chat/completions' | `/doc-ai/v1/job/${string}`
  /** A call without `json`, `sound` or `pages` is a GET. */
  json?: Record<string, unknown>
  /** Sound to be heard. Never used with a speech-making path. */
  sound?: { bytes: Uint8Array<ArrayBuffer>; mime: string; fields: Record<string, string> }
  /** Pictures of handwriting to be read. */
  pages?: { files: Page[]; fields: Record<string, string> }
  timeoutMs: number
}
export type Page = { name: string; bytes: Uint8Array<ArrayBuffer> }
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
    let body: BodyInit | null = null
    if (call.pages) {
      const form = new FormData()
      for (const { name, bytes } of call.pages.files) form.append('file', new Blob([bytes], { type: 'image/png' }), name)
      for (const [k, v] of Object.entries(call.pages.fields)) form.append(k, v)
      body = form
    } else if (call.sound) {
      const form = new FormData()
      const ext = call.sound.mime.split(';')[0]!.split('/')[1]!.replace('mpeg', 'mp3')
      form.append('file', new Blob([call.sound.bytes], { type: call.sound.mime }), `line.${ext}`)
      for (const [k, v] of Object.entries(call.sound.fields)) form.append(k, v)
      body = form
    } else if (call.json) {
      headers['content-type'] = 'application/json'
      body = JSON.stringify(call.json)
    }
    let res: Response
    try {
      res = await fetch(API + call.path, { method: body ? 'POST' : 'GET', headers, body, signal: AbortSignal.timeout(call.timeoutMs) })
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
  const pages = call.pages && { fields: call.pages.fields, sha: await Promise.all(call.pages.files.map(async (f) => hex(await sha256(f.bytes)))) }
  return hex(await sha256(JSON.stringify([call.path, json ?? null, sound ?? null, ...(pages ? [pages] : [])]))).slice(0, 32)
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

export type Heard = { text: string; lang: string | null; langProbability: number | null; words: Timed[]; requestId?: string }

/** A recording as it came in. It is passed on without being turned into text on the way. */
export type Recording = { mime: string; bytes: Uint8Array<ArrayBuffer> }

/** Saaras v4, word for word. `unknown` lets it name the language itself. `timed` also asks when each word was spoken. */
export async function hear(t: Transport, sound: Sound | Recording, lang: Lang | 'unknown', timed = false): Promise<Heard> {
  const body = await send(t, {
    path: '/speech-to-text',
    sound: {
      bytes: 'bytes' in sound ? sound.bytes : fromBase64(sound.b64),
      mime: sound.mime,
      // No key terms: expected words would bend the answer.
      fields: { model: 'saaras:v4', mode: 'verbatim', language_code: lang, ...(timed ? { timestamp_granularity: 'word' } : {}) },
    },
    timeoutMs: 30_000,
  })
  return {
    text: String(body.transcript ?? ''),
    lang: (body.language_code as string | null | undefined) ?? null,
    langProbability: (body.language_probability as number | null | undefined) ?? null,
    words: ((body.words as Timed[] | undefined) ?? []).filter((w) => typeof w?.text === 'string'),
    requestId: body.request_id as string | undefined,
  }
}

/** `heardIn`: the language it found. `there`: the same message in `to`, when that was asked for. */
export type Written = { text: string; heardIn: string | null; there: string }

/**
 * Dictate turns a spoken message into the one that was meant: without "um", and with "Tuesday, no, Wednesday" as Wednesday.
 * It names the language itself, because a parent may speak another one than the child. One call gives both texts.
 */
export async function dictate(t: Transport, sound: Recording, about: string, rules?: string): Promise<Written> {
  const body = await send(t, {
    path: '/v2/dictate',
    sound: { bytes: sound.bytes, mime: sound.mime, fields: { model: 'dictate-v1', context: JSON.stringify({ text: about }), ...(rules ? { output_rules: rules } : {}) } },
    timeoutMs: 40_000,
  })
  const output = body.output as { text?: unknown; degraded?: unknown } | undefined
  return {
    // Unfinished text is what was heard, with every slip in it. A parent can still mend it.
    text: String(body.text ?? '').trim(),
    heardIn: typeof body.language_code === 'string' ? body.language_code : null,
    there: output && !output.degraded && typeof output.text === 'string' ? output.text.trim() : '',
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
  return { mime, b64, requestId: reply.request_id as string | undefined, warnings: ((reply.warnings as unknown[]) ?? []).map((w) => (typeof w === 'string' ? w : JSON.stringify(w))) }
}

/** Sarvam's latest TTS model. `text` carries the feeling. */
export const speakLatest = (t: Transport, model: string, text: string, lang: Lang, speaker?: string): Promise<Spoken> =>
  speak(t, { model, text, language_code: lang, speaker }, 90_000)

/** Bulbul v4 Flash: the flat arm of the test, and the stand-in once early access has ended. */
export const speakPlain = (
  t: Transport,
  text: string,
  lang: Lang,
  speaker: string,
  mood: { pace?: number; pitch?: number; loudness?: number } = {},
): Promise<Spoken> => speak(t, { model: 'bulbul:v4-flash', text, language_code: lang, speaker, ...mood }, 30_000)

/** Mayura for the way people talk, Sarvam Translate for the way they write. `modern-colloquial` leaves half the words in English, so it is not used. */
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
      ...(by === 'mayura' ? { model: 'mayura:v1', mode: 'classic-colloquial', ...(to === 'en-IN' ? {} : { output_script: 'fully-native' }) } : { model: 'sarvam-translate:v1', mode: 'formal' }),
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

/** Sarvam 105B with its thinking off, held to one text in a fixed shape. Returns an empty text when the shape is wrong. */
export async function writeQuestions(t: Transport, rules: string, story: Told[], before: string[] = []): Promise<string[]> {
  const questions = await fillIn(t, rules, before.length ? { story, asked_before: before } : { story }, 'questions', { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 3 }, 0.6)
  return Array.isArray(questions) ? questions.filter((q) => typeof q === 'string') : []
}

/** Sarvam 105B, or the model named, carries a line across by rules of our own. Nothing is returned when it does not come to an end. */
export async function carryByRules(t: Transport, rules: string, line: string, tokens?: number, model?: Chat): Promise<string> {
  const said = await fillIn(t, rules, { line }, 'translation', { type: 'string' }, 0.2, tokens, model)
  return typeof said === 'string' ? said.trim() : ''
}

/** Sarvam's own large model, or an open one that Sarvam's Token Factory runs. */
export type Chat = 'sarvam-105b' | 'gemma4'

/** One answer of the large model, in one named field. An answer that is cut off or has another shape is nothing. */
async function fillIn(t: Transport, rules: string, about: object, field: string, shape: object, temperature: number, tokens = 200, model: Chat = 'sarvam-105b'): Promise<unknown> {
  const body = await send(t, {
    path: '/v2/chat/completions',
    json: {
      model,
      messages: [{ role: 'system', content: rules }, { role: 'user', content: JSON.stringify(about) }],
      reasoning_effort: null,
      temperature,
      max_tokens: tokens,
      response_format: {
        type: 'json_schema',
        json_schema: { name: field, strict: true, schema: { type: 'object', properties: { [field]: shape }, required: [field], additionalProperties: false } },
      },
    },
    timeoutMs: 15_000,
  })
  const said = (body.choices as { message?: { content?: unknown } }[] | undefined)?.[0]?.message?.content
  try {
    return (JSON.parse(String(said)) as Record<string, unknown>)[field]
  } catch {
    return null
  }
}

const DONE = ['completed', 'partially_completed']
const LOST = ['failed', 'rejected']
/** These come back as a description of a picture, not as words somebody wrote. */
const NOT_WORDS = /image|photo|chart|diagram|signature|logo|stamp|page-number/i

/**
 * Document AI reads handwriting. Each picture is its own document, so a line cannot land in the wrong box.
 * Returns the words by file name. A picture it could not read is left out.
 */
export async function readHandwriting(t: Transport, files: Page[], lang: Lang, everyMs = 1200, mostMs = 40_000): Promise<Record<string, string>> {
  const until = Date.now() + mostMs
  const job = await send(t, {
    path: '/doc-ai/v1/job/parse',
    // The setting is called `language` here. `language_code` would be ignored without a word.
    pages: { files, fields: { language: lang, content_type: 'handwritten', output_format: 'json' } },
    timeoutMs: 30_000,
  })
  const id = String(job.job_id ?? '')
  if (!/^[\w-]{1,80}$/.test(id)) throw new SarvamError(502, 'no_job', 'Sarvam gave the job no name')
  for (;;) {
    const { status } = await send(t, { path: `/doc-ai/v1/job/${id}/status`, timeoutMs: 15_000 })
    if (DONE.includes(String(status))) break
    if (LOST.includes(String(status))) throw new SarvamError(502, 'not_read', 'Sarvam could not read the page')
    if (Date.now() + everyMs > until) throw new SarvamError(504, 'timeout', 'Sarvam took too long')
    await wait(everyMs)
  }
  const done = await send(t, { path: `/doc-ai/v1/job/${id}/results`, timeoutMs: 15_000 })
  type Block = { text?: unknown; layout_tag?: unknown; reading_order?: unknown }
  const documents = (done.documents ?? []) as { filename?: unknown; pages?: { blocks?: Block[] }[] }[]
  return Object.fromEntries(
    documents.map((d) => [
      String(d.filename),
      (d.pages ?? [])
        .flatMap((p) => p.blocks ?? [])
        .filter((b) => !NOT_WORDS.test(String(b.layout_tag)))
        .sort((a, b) => Number(a.reading_order) - Number(b.reading_order))
        .map((b) => String(b.text ?? '').trim())
        .filter(Boolean)
        .join(' '),
    ]),
  )
}
