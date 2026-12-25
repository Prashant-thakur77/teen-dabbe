import type { ApiError, Asked, Carried, ErrorCode, Face, Lang, StoredBox, Take, Trace, View, VoiceId } from '../shared/types.ts'
import type { Count, MissRow } from '../shared/evidence.ts'
import type { Recording } from './sound.ts'

export class ApiFail extends Error {
  readonly code: ErrorCode | 'offline'
  readonly retry: boolean
  constructor(code: ErrorCode | 'offline', say: string, retry: boolean) {
    super(say)
    this.code = code
    this.retry = retry
  }
}

async function ask<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    const judge = localStorage.getItem('td.judge')
    res = await fetch(path, {
      method,
      headers: {
        ...(body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}),
        ...(judge ? { 'x-judge-code': judge } : {}),
        ...headers,
      },
      ...(body ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}),
      ...(signal ? { signal } : {}),
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiFail('offline', 'You are offline. The sample still plays.', true)
  }
  if (res.status === 204) return undefined as T
  const json = (await res.json().catch(() => null)) as T | ApiError | null
  if (!res.ok || !json) {
    const err = (json as ApiError | null)?.error
    throw new ApiFail(err?.code ?? 'server', err?.say ?? 'Something broke on our side. Your comic is safe.', err?.retry ?? true)
  }
  return json as T
}

export type Heard = { line: string; cut: boolean; sure: boolean; why: string; langHeard: string | null; trace: Trace[] }
export type Part = { line: string; lang: Lang; face: Face; voice: VoiceId }

export const api = {
  hear(r: Recording, lang: Lang, whose: 'grown-up' | 'child', familyCode = ''): Promise<Heard> {
    const form = new FormData()
    const bytes = Uint8Array.from(atob(r.clip.b64), (c) => c.charCodeAt(0))
    form.append('audio', new File([bytes], 'line.wav', { type: r.clip.mime }))
    for (const [k, v] of Object.entries({ lang, whose, familyCode, seconds: String(r.seconds) })) form.append(k, v)
    return ask('POST', '/api/hear', form)
  },
  perform: (p: Part, engine?: 'plain', signal?: AbortSignal) => ask<{ take: Take; trace: Trace[] }>('POST', '/api/perform', { ...p, engine }, {}, signal),
  carry: (p: Part, to: Lang) => ask<{ carried: Carried; trace: Trace[] }>('POST', '/api/carry', { ...p, to }),
  ask: (story: { line: string; face: Face | null }[], lang: Lang, last: boolean) => ask<{ asked: Asked | null; trace: Trace[] }>('POST', '/api/ask', { story, lang, last }),
  letters: (line: string, lang: Lang) => ask<{ line: string }>('POST', '/api/letters', { line, lang }),

  /** Only pictures of the written lines go out. The drawings stay here. */
  paper(written: { name: string; png: Blob }[], lang: Lang): Promise<{ lines: string[]; trace: Trace[] }> {
    const form = new FormData()
    form.append('lang', lang)
    for (const { name, png } of written) form.append(name, new File([png], name, { type: 'image/png' }))
    return ask('POST', '/api/paper', form)
  },

  makeComic: (b: { boxes: StoredBox[]; childLang: Lang; elderLang: Lang; days: 1 | 7 | 30; guardian: boolean; ownVoice: boolean; shareCounts: boolean; back: boolean }) =>
    ask<{ id: string; ownerKey: string; expires: number }>('POST', '/api/comic', b),
  sampleComic: (to: Lang) => ask<{ id: string; ownerKey: string; expires: number }>('POST', '/api/comic/sample', { to }),
  comic: (id: string, key?: string) => ask<View>('GET', `/api/comic/${id}`, undefined, key ? { 'x-owner-key': key } : {}),
  comicState: (id: string) => ask<{ guesses: number; four: boolean; version: number }>('GET', `/api/comic/${id}/state`),
  guessComic: (id: string, n: number, face: Face, key?: string) =>
    ask<{ meant: Face; right: boolean }>('POST', `/api/comic/${id}/guess`, { n, face }, key ? { 'x-owner-key': key } : {}),
  sendFour: (id: string, box: StoredBox, ownVoice: boolean) => ask<void>('POST', `/api/comic/${id}/four`, { box, ownVoice }),
  endComic: (id: string, key: string) => ask<void>('DELETE', `/api/comic/${id}`, undefined, { 'x-owner-key': key }),

  deal: (seen: string[]) => ask<{ round: string; clip: string; figure: string; standin: boolean }>('POST', '/api/sample/deal', { seen }),
  guess: (b: { round: string; face: Face; heardMs: number; player: string }) =>
    ask<{ meant: Face; right: boolean; arm: 'latest' | 'flat'; lineId: string; line: string; english: string; counted: boolean }>('POST', '/api/sample/guess', b),

  sitDown: (panel: string, b: { hindi: boolean; first: boolean; person: string }) =>
    ask<{ rounds: { round: string; clip: string }[] }>('POST', `/api/listen/${panel}/start`, b),
  listened: (panel: string, b: { round: string; face: Face; heardMs: number; person: string }) => ask<void>('POST', `/api/listen/${panel}/guess`, b),

  miss: (m: MissRow) => ask<void>('POST', '/api/miss', m),
  results: () => ask<{ visitors: Count[]; family: Count[]; misses: number; updated: number }>('GET', '/api/results'),
}
