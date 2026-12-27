import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { LISTENING, readControls, readPanel, whatPeopleHeard, type MissRow } from '../shared/evidence.ts'
import { PAGE_HEADERS } from '../shared/headers.ts'
import { cleanLine } from '../shared/line.ts'
import { isPage, withoutFirst } from '../shared/pages.ts'
import { READERS, type Reader } from '../shared/lines.ts'
import { oneQuestion } from '../shared/question.ts'
import { WRITTEN_BYTES, writtenName } from '../shared/sheet.ts'
import { isFace, isLang, isVoice, LIMITS, type Carried, type Face, type Lang, type StoredBox, type Told, type Trace, type VoiceId } from '../shared/types.ts'
import { checkBox, isSoundKind } from './box.ts'
import { hex, randomId, sha256 } from './bytes.ts'
import type { Comic } from './comic-room.ts'
import { heardFirst, mayGoOn } from './door.ts'
import { asTheFamilySays, dubhashiCarries, theOthers, unsureIn, readBack } from './dubhashi.ts'
import type { Env } from './env.ts'
import { Say } from './errors.ts'
import type { Action } from './gate.ts'
import { hunkaraAsks } from './hunkara.ts'
import { kaanListens } from './kaan.ts'
import { explain, latestIsOpen, natakPerforms, type Stage } from './natak.ts'
import { munshiReads, munshiWrites } from './munshi.ts'
import { previewFor } from './preview.ts'
import { replay } from './replay.ts'
import { asCsv, reportRows } from './report.ts'
import { sampleBoxes } from './sample-comic.ts'
import { CLIPS, deal, figureFor, lineOf, panelClips, type Round } from './samples.ts'
import { live, transliterate, type Transport } from './sarvam.ts'
import { hide, reveal, sealCarried } from './seal.ts'
import { standin } from './standin.ts'

export { ComicRoom } from './comic-room.ts'
export { Gate } from './gate.ts'
export { Ledger } from './ledger.ts'

type C = Context<{ Bindings: Env }>
const app = new Hono<{ Bindings: Env }>()

const DAY = 86_400_000
const ROUND_LIVES = 30 * 60_000
/** Somebody may do half of the listening test tonight and the rest next week. Each line still counts once. */
const PANEL_LIVES = 30 * DAY
const PNG = [0x89, 0x50, 0x4e, 0x47]

// ---------- shared by all routes ----------

app.use('*', async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
  if (c.req.path.startsWith('/api/') && !c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store')
})

app.use('/api/*', async (c, next) => {
  if (c.req.method === 'POST' || c.req.method === 'DELETE') {
    const from = c.req.header('origin')
    if (from && URL.parse(from)?.host !== new URL(c.req.url).host) throw new Say('not_yours', 'Open Teen Dabbe itself to do that.')
  }
  await next()
})
// Counts what really arrives when a request does not say how long it is.
app.use('/api/*', bodyLimit({ maxSize: LIMITS.comicBytes * 1.4, onError: () => { throw new Say('too_big', 'That is too much at once.') } }))

app.onError((e, c) => {
  const say = explain(e)
  // The kind of failure only: no lines, no sound, no addresses, no model names.
  if (say.code === 'server') console.error('server error', e instanceof Error ? e.name : typeof e)
  return c.json(say.toJSON(), say.status as 400)
})

/** On one's own computer a fixed word will do, so `npm run dev` needs no more than a key. Online there is no such word. */
const AT_HOME = (import.meta as { env?: { DEV?: boolean } }).env?.DEV ? 'only on this computer' : ''

function secretOf(env: Env): string {
  const secret = env.ROUND_SECRET || AT_HOME
  if (!secret) throw new Say('server', 'ROUND_SECRET is not set.')
  return secret
}

/** Saved replies were made with the latest voice, whatever the model setting says here. */
const REPLAYED = 'latest'

function transportOf(env: Env): Transport {
  if (env.STANDIN === '1') return standin
  if (env.REPLAY === '1' && env.ASSETS) return replay(env.ASSETS, REPLAYED)
  if (!env.SARVAM_API_KEY) throw new Say('voice_off', 'Natak has lost his voice for now. The samples still play.')
  return live(env.SARVAM_API_KEY)
}

const stageOf = (env: Env): Stage => ({
  transport: transportOf(env),
  latestModel: env.STANDIN === '1' ? 'standin' : env.REPLAY === '1' ? REPLAYED : env.EXPRESSIVE_TTS_MODEL,
  secret: secretOf(env),
})

/** What happened for a box, for "Behind the curtain". Without a key nothing was called, and it says so. */
const told = (env: Env, trace: Trace[]): Trace[] =>
  env.STANDIN === '1' ? trace.map((t) => ({ ...t, product: `stand-in for ${t.product}` }))
    // Plain code really ran. Only an answer of Sarvam's was read from the disk.
    : env.REPLAY === '1' ? trace.map((t) => (/plain code|our own code/.test(t.product) ? t : { ...t, product: `${t.product}, saved answer` }))
      : trace

const ledger = (env: Env) => env.LEDGER.get(env.LEDGER.idFromName('main'))
const room = (env: Env, id: string) => env.COMICS.get(env.COMICS.idFromName(id))

/** With 0 `times` it only asks if there is any left. */
async function gate(c: C, action: Action, times = 1): Promise<'ok' | 'you' | 'everyone'> {
  const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)
  const judge = !!c.env.JUDGE_CODE && c.req.header('x-judge-code') === c.env.JUDGE_CODE
  // Stand-in answers cost nothing, and every browser test comes from one address.
  const more = c.env.STANDIN === '1' ? 100 : judge ? 5 : 1
  return c.env.GATE.get(c.env.GATE.idFromName(today)).use(c.req.header('cf-connecting-ip') ?? 'local', action, more, judge, times)
}

/** Run at home, with one's own key. Online every request carries the mark of Cloudflare's door, and none can get in under this name. */
const atHome = (c: C) => ['localhost', '127.0.0.1'].includes(new URL(c.req.url).hostname) && !c.req.header('cf-ray')

async function allow(c: C, action: Action, times = 1): Promise<void> {
  // Saved answers cost nothing, and one's own key is one's own to use up. The limit is there for strangers.
  if (c.env.REPLAY === '1' || atHome(c)) return
  const answer = await gate(c, action, times)
  if (answer === 'you') throw new Say('limit_you', 'That is all for you today. The samples still play.')
  if (answer === 'everyone') throw new Say('limit_all', 'The stage is full for today. The samples still play.')
}

async function body<T>(c: C): Promise<Partial<T>> {
  const b: unknown = await c.req.json().catch(() => null)
  if (typeof b !== 'object' || b === null) throw new Say('bad_input', 'That could not be read.')
  return b as Partial<T>
}

function lineFrom(b: { line?: unknown; lang?: unknown; face?: unknown; voice?: unknown }): { line: string; lang: Lang; face: Face; voice: VoiceId } {
  if (!isLang(b.lang) || !isFace(b.face) || !isVoice(b.voice) || typeof b.line !== 'string') throw new Say('bad_input', 'Something is missing in this box.')
  const { line } = cleanLine(b.line.slice(0, 2000), b.lang)
  if (!line) throw new Say('bad_input', 'There are no words in this box yet.')
  return { line, lang: b.lang, face: b.face, voice: b.voice }
}

// ---------- the stage ----------

app.get('/api/health', (c) =>
  c.json({
    ok: true,
    voice: c.env.STANDIN === '1' ? 'standin' : c.env.REPLAY === '1' ? 'replay' : !c.env.SARVAM_API_KEY ? 'off' : latestIsOpen(c.env.EXPRESSIVE_TTS_MODEL) ? 'latest' : 'plain',
    clips: CLIPS.length,
  }),
)

app.post('/api/hear', async (c) => {
  const form = await c.req.parseBody()
  const file = form.audio
  const lang = form.lang
  if (!(file instanceof File) || !isLang(lang)) throw new Say('bad_input', 'That recording could not be read.')
  if (file.size > LIMITS.clipBytes) throw new Say('too_big', 'That was too long. Fifteen seconds is the most.')
  if (form.whose !== 'grown-up') {
    // Only wrong codes are counted. A family that has the right one may record as often as anybody else.
    await allow(c, 'family', 0)
    if (!c.env.FAMILY_CODE || form.familyCode !== c.env.FAMILY_CODE) {
      await allow(c, 'family')
      throw new Say('consent_needed', "Say the child's line yourself, just as the child said it. A child's own voice needs a family code.")
    }
  }
  await allow(c, 'hear')
  const mime = file.type.replace(/\s/g, '')
  if (!isSoundKind(mime) || file.size === 0) throw new Say('bad_input', 'That sound cannot be read.')
  const sound = { mime, bytes: new Uint8Array(await file.arrayBuffer()) }
  const heard = await kaanListens(transportOf(c.env), sound, lang, Number(form.seconds) || 0)
  return c.json({ ...heard, trace: told(c.env, heard.trace) })
})

/** A parent's own few words for the message with the link. Only a grown-up is there: the page asks after a parent has made the link. */
app.post('/api/note', async (c) => {
  const form = await c.req.parseBody()
  const file = form.audio
  if (!(file instanceof File) || !isLang(form.to)) throw new Say('bad_input', 'That recording could not be read.')
  if (file.size > LIMITS.clipBytes) throw new Say('too_big', 'That was too long. Twenty seconds is the most.')
  const mime = file.type.replace(/\s/g, '')
  if (!isSoundKind(mime) || file.size === 0) throw new Say('bad_input', 'That sound cannot be read.')
  await allow(c, 'note')
  const { trace, ...note } = await munshiWrites(transportOf(c.env), { mime, bytes: new Uint8Array(await file.arrayBuffer()) }, form.to)
  return c.json({ ...note, trace: told(c.env, trace) })
})

app.post('/api/perform', async (c) => {
  const b = await body<{ line: string; lang: Lang; face: Face; voice: VoiceId; engine: string }>(c)
  const p = lineFrom(b)
  await allow(c, 'perform')
  const stage = stageOf(c.env)
  // First the guard, then the voice: a line that may not go on stage never reaches it.
  const trace = await mayGoOn(stage.transport, p.line, p.lang)
  const done = await natakPerforms(stage, { ...p, plain: b.engine === 'plain' })
  const { face, lang, voice, arm, check } = done.take
  const proof = await hide(stage.secret, { id: randomId(9), row: { face, lang, voice, arm, missing: check.missing.length, added: check.added.length, changed: check.changed?.length ?? 0 } } satisfies Proof)
  return c.json({ take: done.take, proof, trace: told(c.env, [trace, ...done.trace]) })
})

/** Shows that a performance really took place, for a later "Not like that". It has no words in it. */
type Proof = { id: string; row: Omit<MissRow, 'kind' | 'take'> }

/**
 * `his`: the line as the parent wrote it for him. Empty when he is to hear hers as it is.
 * `tape`: the words go under a real recording, so no voice says them.
 */
app.post('/api/carry', async (c) => {
  const b = await body<{ line: string; lang: Lang; face: Face; voice: VoiceId; to: Lang; his: string; tape: boolean }>(c)
  const tape = b.tape === true
  const p = lineFrom(tape ? { ...b, face: 'laugh', voice: 'dost' } : b)
  if (!isLang(b.to) || b.to === p.lang) throw new Say('bad_input', 'Pick another language to carry it into.')
  if (b.his !== undefined && typeof b.his !== 'string') throw new Say('bad_input', 'That could not be read.')
  const his = b.his === undefined ? undefined : cleanLine(b.his.slice(0, 2000), b.to).line
  // Translated, compared and performed: twice the work of a line in her own language.
  if (his !== '') await allow(c, 'perform', his || tape ? 1 : 2)
  const stage = stageOf(c.env)
  const checked = his === '' ? [] : [await mayGoOn(stage.transport, his ?? p.line, his === undefined ? p.lang : b.to)]
  const across = his === undefined ? await dubhashiCarries(stage.transport, p.line, p.lang, b.to, p.voice) : asTheFamilySays(p.line, his)
  const [maybe, ...rest] = theOthers(across, p.line)
  const { passed } = across.guard
  const [done, back] = await Promise.all([
    passed && !tape ? natakPerforms(stage, { ...p, line: across.line, lang: b.to }) : null,
    readBack(stage.transport, passed ? across.line : maybe?.line, b.to, p.lang, p.line, passed && his === undefined),
  ])
  const carried: Carried = await sealCarried(stage.secret, p.line, {
    lang: b.to,
    line: across.line,
    guard: across.guard,
    take: done?.take ?? null,
  })
  const others = passed && maybe ? [maybe, ...rest] : rest
  return c.json({ carried, ...(passed ? unsureIn(across) : { maybe }), back, others, trace: told(c.env, [...checked, ...across.trace, ...(done?.trace ?? [])]) })
})

/** What the other translations say in her language. Asked only when somebody opens them. */
app.post('/api/back', async (c) => {
  const { lines, lang, to, hers } = await body<{ lines: unknown[]; lang: Lang; to: Lang; hers: string }>(c)
  if (!isLang(lang) || !isLang(to) || lang === to || !Array.isArray(lines) || !lines.length || lines.length > 3) throw new Say('bad_input', 'There are no words here yet.')
  await allow(c, 'hear')
  const t = transportOf(c.env)
  return c.json({ backs: await Promise.all(lines.map(async (l) => (await readBack(t, typeof l === 'string' ? cleanLine(l.slice(0, 500), lang).line : undefined, lang, to, typeof hers === 'string' ? hers : '')) ?? null)) })
})

/** Three boxes, and the four of the comic they carry on from. */
const STORY_BOXES = 7

/** One question about the lines so far. The page has its own if this finds none, so it is never an error that she sees. */
app.post('/api/ask', async (c) => {
  const b = await body<{ story: { line: unknown; face: unknown }[]; lang: Lang; last: boolean; before?: unknown }>(c)
  const { lang } = b
  if (!isLang(lang) || !Array.isArray(b.story) || b.story.length > STORY_BOXES) throw new Say('bad_input', 'There is no story here yet.')
  const story = b.story.flatMap((told): Told[] => {
    const says = typeof told?.line === 'string' ? cleanLine(told.line.slice(0, 2000), lang).line : ''
    return says ? [{ says, feeling: isFace(told.face) ? told.face : null }] : []
  })
  if (!story.length) throw new Say('bad_input', 'There is no story here yet.')
  // Only what could have been one of our own questions is passed on.
  const before = (Array.isArray(b.before) ? b.before.slice(0, STORY_BOXES) : []).flatMap((q): string[] => [typeof q === 'string' ? oneQuestion(q.slice(0, 200), lang) : null].filter((x) => x !== null))
  await allow(c, 'ask')
  // A recording that plays in a box was never performed, so its words may not have been looked at yet. Nobody asks a child why she was beaten.
  const answer = async () => {
    await Promise.all([...new Set(story.map((s) => s.says))].map((line) => mayGoOn(transportOf(c.env), line, lang)))
    return hunkaraAsks(transportOf(c.env), story, lang, b.last === true, before)
  }
  const { asked, trace } = await answer().catch((e: unknown) => {
    // Without a key only the usual stories have a saved question. For the others the page has one of its own.
    if (c.env.REPLAY === '1' && e instanceof Say && e.code === 'bad_input') return { asked: null, trace: [] }
    throw e
  })
  return c.json({ asked, trace: told(c.env, trace) })
})

/** Before a recording stays in a box: may its words go on stage? The recording itself is heard again when the link is made. */
app.post('/api/fit', async (c) => {
  const b = await body<{ line: string; lang: Lang }>(c)
  const lang = isLang(b.lang) ? b.lang : null
  const line = lang && typeof b.line === 'string' ? cleanLine(b.line.slice(0, 500), lang).line : ''
  if (!lang || !line) throw new Say('bad_input', 'There are no words here yet.')
  await allow(c, 'hear')
  return c.json({ trace: told(c.env, [await mayGoOn(transportOf(c.env), line, lang)]) })
})

app.post('/api/letters', async (c) => {
  const b = await body<{ line: string; lang: Lang }>(c)
  if (typeof b.line !== 'string' || !isLang(b.lang)) throw new Say('bad_input', 'There are no words here yet.')
  await allow(c, 'hear')
  const t0 = Date.now()
  // The end mark waits for the letters of her language: a question is known by its words, and "kahan" is not one in English.
  const typed = cleanLine(b.line.slice(0, 500), 'en-IN').line.replace(/\.$/, '')
  const { line } = cleanLine(await transliterate(transportOf(c.env), typed, b.lang), b.lang)
  return c.json({ line, trace: told(c.env, [{ who: 'Munshi', product: 'Transliterate', did: 'wrote the line in its own letters', ms: Date.now() - t0, result: line }]) })
})

/** Up to three pictures, each with one written line. The drawings never come here. */
app.post('/api/paper', async (c) => {
  const form = await c.req.parseBody()
  if (!isLang(form.lang)) throw new Say('bad_input', 'Which language is it written in?')
  const files = await Promise.all(
    [0, 1, 2].map(writtenName).flatMap((name) => {
      const file = form[name]
      return file instanceof File ? [file.arrayBuffer().then((b) => ({ name, bytes: new Uint8Array(b) }))] : []
    }),
  )
  if (files.length === 0) throw new Say('bad_input', 'Nothing is written on this sheet.')
  if (files.some((f) => f.bytes.length > WRITTEN_BYTES)) throw new Say('too_big', 'That picture is too big.')
  if (files.some((f) => PNG.some((v, i) => f.bytes[i] !== v))) throw new Say('bad_input', 'That picture cannot be used.')
  await allow(c, 'paper')
  const { lines, trace } = await munshiReads(transportOf(c.env), files, form.lang)
  return c.json({ lines, trace: told(c.env, trace) })
})

// ---------- family comics ----------

app.post('/api/comic', async (c) => {
  const b = await body<{ boxes: unknown[]; childLang: Lang; elderLang: Lang; days: number; guardian: boolean; ownVoice: boolean; shareCounts: boolean; back?: boolean }>(c)
  if (b.guardian !== true) throw new Say('consent_needed', 'A grown-up has to say yes first.')
  if (!isLang(b.childLang) || !isLang(b.elderLang) || ![1, 7, 30].includes(Number(b.days))) throw new Say('bad_input', 'Pick a language and how long the link lives.')
  if (!Array.isArray(b.boxes) || b.boxes.length < 1 || b.boxes.length > 3) throw new Say('bad_input', 'A comic has one to three boxes.')
  const boxes = await Promise.all(
    b.boxes.map((raw, i) => checkBox(secretOf(c.env), raw, (i + 1) as 1 | 2 | 3, 'child', b.ownVoice === true)),
  )
  await allow(c, 'link')
  const readable = await captioned(c, boxes, b.elderLang)
  return c.json(await openComic(c.env, { childLang: b.childLang, elderLang: b.elderLang, shareCounts: b.shareCounts === true, back: b.back === true }, Number(b.days), readable), 201)
})

/** The sample story as a real private comic, so anyone can be the grandfather and then the child. */
app.post('/api/comic/sample', async (c) => {
  const { to } = await body<{ to: Reader }>(c)
  if (!READERS.includes(to as Reader)) throw new Say('bad_input', 'Pick one of the three languages.')
  if (!c.env.ASSETS) throw new Say('voice_off', 'The sample comic has no voices yet.')
  await allow(c, 'link')
  const boxes = await sampleBoxes(c.env.ASSETS, secretOf(c.env), to as Reader)
  return c.json(await openComic(c.env, { childLang: 'hi-IN', elderLang: to as Reader, shareCounts: false }, 1, boxes), 201)
})

async function openComic(env: Env, about: Pick<Comic, 'childLang' | 'elderLang' | 'shareCounts' | 'back'>, days: number, boxes: StoredBox[]) {
  const id = randomId()
  const ownerKey = randomId()
  const expires = Date.now() + days * DAY
  await room(env, id).create({ ...about, expires, made: Date.now() }, ownerKey, boxes)
  return { id, ownerKey, expires }
}

/**
 * Words under a real recording, in the other reader's language: only those that whoever sends it has seen, and that were sealed then.
 * A recording that could not be checked does not go out at all.
 */
async function captioned(c: C, boxes: StoredBox[], to: Lang): Promise<StoredBox[]> {
  return Promise.all(
    boxes.map(async (raw) => {
      if (raw.plays !== 'own') return raw
      const { carried, ...box } = { ...raw }
      const { line, own } = box
      if (!line || !own) return raw
      await allow(c, 'perform')
      await heardFirst(transportOf(c.env), { ...raw, line, own })
      const seen = box.lang === to ? { line, lang: to, translated: false } : carried?.guard.passed && carried.lang === to ? { line: carried.line, lang: to, translated: true } : { line, lang: box.lang, translated: false }
      return { ...box, carried: null, caption: seen }
    }),
  )
}

const ended = () => new Say('gone', 'This comic has ended and was deleted.')

async function openRoom(c: C) {
  const id = c.req.param('id') ?? ''
  const r = room(c.env, id)
  const status = /^[\w-]{22}$/.test(id) ? await r.status() : 'unknown'
  if (status === 'ended') throw ended()
  if (status === 'unknown') throw new Say('not_found', 'There is no comic here.')
  return { id, r, key: c.req.header('x-owner-key') ?? null }
}

app.get('/api/comic/:id', async (c) => {
  const { r, key } = await openRoom(c)
  c.header('X-Robots-Tag', 'noindex')
  const view = await r.view(key, c.req.query('look') === '1', c.req.header('x-four-key') ?? null)
  if (!view) throw ended()
  return c.json(view)
})

app.get('/api/comic/:id/state', async (c) => c.json(await (await openRoom(c)).r.state()))

/** Stands for a comic in the count. Nobody can get from it to the link. */
const markOf = async (env: Env, id: string): Promise<string> => hex(await sha256(`${secretOf(env)}:${id}`)).slice(0, 20)

app.post('/api/comic/:id/guess', async (c) => {
  const { id, r, key } = await openRoom(c)
  const b = await body<{ n: number; face: Face }>(c)
  if (![1, 2, 3, 4].includes(Number(b.n)) || !isFace(b.face)) throw new Say('bad_input', 'Pick one of the four faces.')
  const g = await r.guess(Number(b.n), b.face, key)
  if ('error' in g) throw new Say(g.error ?? 'not_found', g.error === 'not_yours' ? 'This box is for someone else to guess.' : 'There is nothing to guess here.')
  if (g.counted) {
    await ledger(c.env).guess({ source: 'family', set: 'family', ...g.counted, meant: g.meant, heard: g.heard, heardMs: 1000, player: 'family', round: `${await markOf(c.env, id)}:${b.n}` })
    // Deleted in this very moment? Then this count goes too.
    if ((await r.status()) !== 'open') await ledger(c.env).forget(await markOf(c.env, id))
  }
  return c.json({ meant: g.meant, right: g.right, first: g.first })
})

app.post('/api/comic/:id/four', async (c) => {
  const { r } = await openRoom(c)
  const b = await body<{ box: unknown; ownVoice: boolean; fourKey: string }>(c)
  // His phone makes the key before it sends, so a box whose answer was lost on the way can be sent again.
  const fourKey = String(b.fourKey ?? '')
  if (!/^[\w-]{22,40}$/.test(fourKey)) throw new Say('bad_input', 'Please reload the page.')
  const box = await checkBox(secretOf(c.env), b.box, 4, 'elder', b.ownVoice === true)
  await allow(c, 'four')
  const childLang = await r.childLang()
  if (!childLang) throw ended()
  const [readable] = await captioned(c, [box], childLang)
  const answer = await r.four(readable!, fourKey)
  if (answer === 'ended') throw ended()
  return c.json({ yours: answer === 'yours' }, 201)
})

app.delete('/api/comic/:id', async (c) => {
  const { id, r, key } = await openRoom(c)
  if (!(await r.end(key))) throw new Say('not_yours', 'Only the one who made this comic can delete it.')
  await ledger(c.env).forget(await markOf(c.env, id))
  return c.body(null, 204)
})

// ---------- the ear game and the listening test ----------

const dice = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32

app.post('/api/sample/deal', async (c) => {
  const b = await body<{ seen: string[] }>(c)
  const seen = new Set((Array.isArray(b.seen) ? b.seen : []).map(String).slice(0, 40))
  if (CLIPS.length === 0) throw new Say('voice_off', 'The ear game has no voices yet.')
  const clip = deal(seen, await ledger(c.env).plays(), dice)
  if (!clip) throw new Say('not_found', 'You have heard them all.')
  const round = await hide(secretOf(c.env), { id: randomId(9), clip, until: Date.now() + ROUND_LIVES } satisfies Round)
  return c.json({ round, clip: `/sample/c/${clip.file}`, figure: figureFor(clip.voice), standin: clip.standin })
})

app.post('/api/sample/guess', async (c) => {
  const b = await body<{ round: string; face: Face; heardMs: number; player: string }>(c)
  const round = await reveal<Round>(secretOf(c.env), String(b.round ?? ''))
  if (!round || round.panel || round.until < Date.now()) throw new Say('gone', 'That round is over. Take another.')
  if (!isFace(b.face)) throw new Say('bad_input', 'Pick one of the four faces.')
  const { clip } = round
  const line = lineOf(clip)
  // The answer goes out below, so this round is used up now, counted or not.
  // One address counts at most 200 guesses a day. After that the game goes on, uncounted.
  const counted =
    (await ledger(c.env).spend(round.id)) &&
    !clip.standin &&
    (await gate(c, 'guess')) === 'ok' &&
    (await ledger(c.env).guess({
      source: 'visitor', lineId: clip.line, set: clip.set, lang: 'hi-IN', voice: clip.voice, arm: clip.arm,
      meant: clip.face, heard: b.face, heardMs: Number(b.heardMs) || 0, player: String(b.player ?? '').slice(0, 40), round: round.id,
    }))
  return c.json({ meant: clip.face, right: clip.face === b.face, arm: clip.arm, lineId: clip.line, line: line.line, english: line.english, counted })
})

app.post('/api/listen/:panel/start', async (c) => {
  const panel = c.req.param('panel')
  if (!/^[a-z0-9-]{1,24}$/.test(panel)) throw new Say('not_found', 'There is no test here.')
  const b = await body<{ hindi: boolean; first: boolean; person: string }>(c)
  const person = String(b.person ?? '')
  if (person.length < 16 || person.length > 40) throw new Say('bad_input', 'Please reload the page.')
  if (CLIPS.length === 0 || CLIPS.some((x) => x.standin)) throw new Say('voice_off', 'The test is not ready: its clips are stand-ins.')
  await allow(c, 'sit')
  const seat = await ledger(c.env).sit(panel, person, b.hindi === true, b.first === true)
  const rounds = await Promise.all(
    panelClips(seat, dice).map(async (clip) => ({
      round: await hide(secretOf(c.env), { id: `${panel}:${person}:${clip.line}`, clip, until: Date.now() + PANEL_LIVES, seat, panel } satisfies Round),
      clip: `/sample/c/${clip.file}`,
    })),
  )
  return c.json({ rounds })
})

app.post('/api/listen/:panel/guess', async (c) => {
  const b = await body<{ round: string; face: Face; heardMs: number; person: string }>(c)
  const round = await reveal<Round>(secretOf(c.env), String(b.round ?? ''))
  if (!round || round.panel !== c.req.param('panel') || round.until < Date.now()) throw new Say('gone', 'That round is over.')
  if (!isFace(b.face)) throw new Say('bad_input', 'Pick one of the four faces.')
  const { clip } = round
  await ledger(c.env).guess({
    source: 'panel', panel: round.panel, seat: round.seat, lineId: clip.line, set: clip.set, lang: 'hi-IN', voice: clip.voice,
    arm: clip.arm, meant: clip.face, heard: b.face, heardMs: Number(b.heardMs) || 0, player: String(b.person), round: round.id,
  })
  return c.body(null, 204)
})

app.get('/api/listen/:panel/export', async (c) => {
  if (!c.env.PANEL_KEY || c.req.header('x-panel-key') !== c.env.PANEL_KEY) throw new Say('not_yours', 'This needs the panel key.')
  return c.json({ rows: await ledger(c.env).exportPanel(c.req.param('panel')) })
})

// ---------- what did not land ----------

/** Sent only after a grown-up has ticked the box for it. The row comes from the proof, so nobody can make one up. */
app.post('/api/miss', async (c) => {
  const b = await body<{ kind: MissRow['kind']; take: number; proof: string }>(c)
  const done = await reveal<Proof>(secretOf(c.env), String(b.proof ?? ''))
  if (!done?.row || !['feeling', 'word', 'voice'].includes(String(b.kind))) throw new Say('bad_input', 'That could not be read.')
  await allow(c, 'miss')
  if (c.env.STANDIN !== '1' && (await ledger(c.env).spend(done.id))) {
    await ledger(c.env).miss({ ...done.row, kind: b.kind!, take: Math.min(9, Math.max(0, Math.trunc(Number(b.take)) || 0)) })
  }
  return c.body(null, 204)
})

app.get('/api/results', async (c) => {
  const l = ledger(c.env)
  const [visitors, family, misses] = await Promise.all([l.counts('visitor'), l.counts('family'), l.misses()])
  c.header('Cache-Control', 'public, max-age=30')
  return c.json({ visitors, family, misses: misses.length, updated: Date.now() })
})

app.get('/api/report.json', async (c) => {
  const l = ledger(c.env)
  const rows = reportRows(await l.wrong(), await l.misses())
  c.header('Cache-Control', 'public, max-age=30')
  return c.json({ made: new Date().toISOString(), panel: readPanel(LISTENING.rows), controls: readControls(), visitors: whatPeopleHeard(await l.counts('visitor')), rows })
})

app.get('/api/report.csv', async (c) => {
  const l = ledger(c.env)
  c.header('Cache-Control', 'public, max-age=30')
  c.header('Content-Type', 'text/csv; charset=utf-8')
  c.header('Content-Disposition', 'attachment; filename="teen-dabbe-report.csv"')
  return c.body(asCsv(reportRows(await l.wrong(), await l.misses())))
})

app.all('/api/*', () => {
  throw new Say('not_found', 'There is nothing here.')
})

// ---------- pages ----------

/** The one page there is. Its script shows what belongs to the address. */
async function pageAt(c: C, status: 200 | 404, change = (html: string) => html): Promise<Response> {
  const page = await c.env.ASSETS!.fetch(new URL('/', c.req.url).toString())
  const html = change(withoutFirst(await page.text()))
  const res = new Response(html, { status, headers: page.headers })
  for (const [name, value] of Object.entries(PAGE_HEADERS)) res.headers.set(name, value)
  // The development server adds scripts of its own to the page, which the policy would block.
  if (html.includes('/@vite/client')) res.headers.delete('Content-Security-Policy')
  return res
}

app.get('/c/:id', async (c) => {
  const id = c.req.param('id')
  const lang = /^[\w-]{22}$/.test(id) ? await room(c.env, id).guestLang() : null
  const res = await pageAt(c, lang ? 200 : 404, (html) => previewFor(html, lang ?? 'en-IN', new URL(c.req.url).origin))
  res.headers.set('X-Robots-Tag', 'noindex')
  res.headers.set('Cache-Control', 'no-store, no-transform')
  return res
})

app.get('*', (c) => pageAt(c, isPage(new URL(c.req.url).pathname) ? 200 : 404))

export default app
