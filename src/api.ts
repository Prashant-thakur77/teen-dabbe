import type { ApiError, Asked, Carried, ErrorCode, Face, Lang, Note, Pair, StoredBox, Take, Trace, View, VoiceId } from '../shared/types.ts'
import type { Count, MissRow } from '../shared/evidence.ts'
import { passOf } from './keep.ts'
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

/** A button that waits for ever looks broken. Small questions get this long, big ones `LONG`. */
const SHORT = 20_000
/** For whatever carries sound over a slow line, or makes some. */
const LONG = 180_000
type Extra = { headers?: Record<string, string>; signal?: AbortSignal | undefined; wait?: number }

async function ask<T>(method: string, path: string, body?: unknown, { headers = {}, signal, wait = SHORT }: Extra = {}): Promise<T> {
  const limit = new AbortController()
  let late = false
  const clock = setTimeout(() => { late = true; limit.abort() }, wait)
  const leave = () => limit.abort()
  signal?.addEventListener('abort', leave)
  try {
    return await askOnce<T>(method, path, body, headers, limit.signal)
  } catch (e) {
    if (late) throw new ApiFail('server', 'The answer took too long. Try again.', true)
    throw e
  } finally {
    clearTimeout(clock)
    signal?.removeEventListener('abort', leave)
  }
}

async function askOnce<T>(method: string, path: string, body: unknown, headers: Record<string, string>, signal: AbortSignal): Promise<T> {
  const judge = passOf()
  let res: Response
  try {
    res = await fetch(path, {
      method,
      headers: {
        ...(body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}),
        ...(judge ? { 'x-judge-code': judge } : {}),
        ...headers,
      },
      ...(body ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}),
      signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiFail('offline', 'You are offline. Try again when you are back.', true)
  }
  if (res.status === 204) return undefined as T
  const json = (await res.json().catch(() => null)) as T | ApiError | null
  signal.throwIfAborted()
  if (!res.ok || !json) {
    const err = (json as ApiError | null)?.error
    throw new ApiFail(err?.code ?? 'server', err?.say ?? 'Something broke on our side. Your comic is safe.', err?.retry ?? true)
  }
  return json as T
}

const owner = (key?: string): Record<string, string> => (key ? { 'x-owner-key': key } : {})

export type Heard = { line: string; cut: boolean; sure: boolean; why: string; apart: Pair[]; langHeard: string | null; trace: Trace[] }
/** A translation that did not go on. `unsure`: words of hers that he may not know. */
export type Other = { line: string; unsure?: string[] }
/** `maybe` was in doubt, and nothing better was found. `back` is his line, or `maybe`, carried back into her language. `others` are there for whoever sees that the first is wrong. */
export type Across = { carried: Carried; unsure?: string[]; maybe?: Other; back?: string; others: Other[]; trace: Trace[] }
export type Part = { line: string; lang: Lang; face: Face; voice: VoiceId }

export const api = {
  hear(r: Recording, lang: Lang, whose: 'grown-up' | 'child', familyCode = ''): Promise<Heard> {
    const form = new FormData()
    const bytes = Uint8Array.from(atob(r.clip.b64), (c) => c.charCodeAt(0))
    form.append('audio', new File([bytes], 'line.wav', { type: r.clip.mime }))
    for (const [k, v] of Object.entries({ lang, whose, familyCode, seconds: String(r.seconds) })) form.append(k, v)
    return ask('POST', '/api/hear', form, { wait: LONG })
  },
  /** A message of a grown-up, to go with the link. */
  note(r: Recording, to: Lang): Promise<Note & { trace: Trace[] }> {
    const form = new FormData()
    form.append('audio', new File([Uint8Array.from(atob(r.clip.b64), (c) => c.charCodeAt(0))], 'note.wav', { type: r.clip.mime }))
    form.append('to', to)
    return ask('POST', '/api/note', form, { wait: LONG })
  },
  perform: (p: Part, engine?: 'plain', signal?: AbortSignal) => ask<{ take: Take; proof: string; trace: Trace[] }>('POST', '/api/perform', { ...p, engine }, { signal, wait: LONG }),
  /** `his` is the line as a parent wrote it, or empty to let him hear hers. For words under a recording there is no face and no voice. */
  carry: (p: Part | Pick<Part, 'line' | 'lang'>, to: Lang, his?: string) => ask<Across>('POST', '/api/carry', { ...p, to, his, ...('face' in p ? {} : { tape: true }) }, { wait: LONG }),
  /** What the other translations say in her language. */
  backs: (lines: string[], lang: Lang, to: Lang, hers: string) => ask<{ backs: (string | null)[] }>('POST', '/api/back', { lines, lang, to, hers }, { wait: LONG }),
  ask: (story: { line: string; face: Face | null }[], lang: Lang, last: boolean, before: string[] = []) => ask<{ asked: Asked | null; trace: Trace[] }>('POST', '/api/ask', { story, lang, last, before }, { wait: LONG }),
  /** May these words go on stage? It fails with the reason when they may not. */
  fit: (line: string, lang: Lang, signal?: AbortSignal) => ask<{ trace: Trace[] }>('POST', '/api/fit', { line, lang }, { signal }),
  letters: (line: string, lang: Lang) => ask<{ line: string; trace: Trace[] }>('POST', '/api/letters', { line, lang }),

  /** Only pictures of the written lines go out. The drawings stay here. */
  paper(written: { name: string; png: Blob }[], lang: Lang): Promise<{ lines: string[]; trace: Trace[] }> {
    const form = new FormData()
    form.append('lang', lang)
    for (const { name, png } of written) form.append(name, new File([png], name, { type: 'image/png' }))
    return ask('POST', '/api/paper', form, { wait: LONG })
  },

  makeComic: (b: { boxes: StoredBox[]; childLang: Lang; elderLang: Lang; days: 1 | 7 | 30; guardian: boolean; ownVoice: boolean; shareCounts: boolean; back: boolean }) =>
    ask<{ id: string; ownerKey: string; expires: number }>('POST', '/api/comic', b, { wait: LONG }),
  sampleComic: (to: Lang) => ask<{ id: string; ownerKey: string; expires: number }>('POST', '/api/comic/sample', { to }),
  /** `look` is the maker's look at the other page: with the answers, and without any guess. */
  comic: (id: string, key?: string, look = false, fourKey?: string) =>
    ask<View>('GET', `/api/comic/${id}${look ? '?look=1' : ''}`, undefined, { headers: { ...owner(key), ...(fourKey ? { 'x-four-key': fourKey } : {}) }, wait: LONG }),
  comicState: (id: string) => ask<{ guesses: number; four: boolean; version: number }>('GET', `/api/comic/${id}/state`),
  guessComic: (id: string, n: number, face: Face, key?: string) =>
    ask<{ meant: Face; right: boolean; first: boolean }>('POST', `/api/comic/${id}/guess`, { n, face }, { headers: owner(key) }),
  sendFour: (id: string, box: StoredBox, ownVoice: boolean, fourKey: string) => ask<{ yours: boolean }>('POST', `/api/comic/${id}/four`, { box, ownVoice, fourKey }, { wait: LONG }),
  endComic: (id: string, key: string) => ask<void>('DELETE', `/api/comic/${id}`, undefined, { headers: owner(key) }),

  deal: (seen: string[]) => ask<{ round: string; clip: string; figure: string; standin: boolean }>('POST', '/api/sample/deal', { seen }),
  guess: (b: { round: string; face: Face; heardMs: number; player: string }) =>
    ask<{ meant: Face; right: boolean; arm: 'latest' | 'flat'; lineId: string; line: string; english: string; counted: boolean }>('POST', '/api/sample/guess', b),

  sitDown: (panel: string, b: { hindi: boolean; first: boolean; person: string }) =>
    ask<{ rounds: { round: string; clip: string }[] }>('POST', `/api/listen/${panel}/start`, b),
  listened: (panel: string, b: { round: string; face: Face; heardMs: number; person: string }) => ask<void>('POST', `/api/listen/${panel}/guess`, b),

  miss: (m: { kind: MissRow['kind']; take: number; proof: string }) => ask<void>('POST', '/api/miss', m),
  results: () => ask<{ visitors: Count[]; family: Count[]; misses: number; updated: number }>('GET', '/api/results'),
}
