import { env, exports } from 'cloudflare:workers'
import { runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ALLOWED } from '../../worker/gate.ts'
import { reopen } from '../../worker/natak.ts'
import type { Carried, StoredBox, Take } from '../../shared/types.ts'
import type { View } from '../../shared/types.ts'
import { fakeSarvam, toClip } from './fake-sarvam.ts'

let address = 0
const call = (method: string, path: string, json?: unknown, key?: string, fourKey?: string) =>
  exports.default.fetch(
    new Request(`https://td.test${path}`, {
      method,
      headers: { 'cf-connecting-ip': `10.2.0.${address}`, ...(key ? { 'x-owner-key': key } : {}), ...(fourKey ? { 'x-four-key': fourKey } : {}) },
      ...(json ? { body: JSON.stringify(json) } : {}),
    }),
  )
/** A recording in which somebody really says this. */
const tape = (line: string, b64 = toClip(line)) => ({ n: 1, by: 'child', drawing, plays: 'own', lang: 'hi-IN', line, take: null, carried: null, own: { mime: 'audio/webm;codecs=opus', b64 } })
const drawing = { strokes: [{ c: 1, w: 10, p: [100, 100, 200, 200] }] }

async function performed(face = 'angry', line = 'मेरा आम कहाँ गया?', to: string | null = 'ta-IN'): Promise<StoredBox> {
  const { take } = (await (await call('POST', '/api/perform', { line, lang: 'hi-IN', face, voice: 'raja' })).json()) as { take: Take }
  const carried = to
    ? ((await (await call('POST', '/api/carry', { line: take.line, lang: 'hi-IN', face, voice: 'raja', to })).json()) as { carried: Carried }).carried
    : null
  return { n: 1, by: 'child', drawing, plays: 'performed', lang: 'hi-IN', take, carried, own: null }
}
const make = (boxes: unknown[], more = {}) =>
  call('POST', '/api/comic', { boxes, childLang: 'hi-IN', elderLang: 'ta-IN', days: 7, guardian: true, ownVoice: false, shareCounts: false, ...more })
async function comic(boxes: unknown[], more = {}) {
  return (await (await make(boxes, more)).json()) as { id: string; ownerKey: string; expires: number }
}

beforeEach(() => {
  address++
  reopen()
})
afterEach(() => vi.unstubAllGlobals())

describe('the link', () => {
  it('gives him nothing that names the face until he has guessed', async () => {
    fakeSarvam()
    const { id } = await comic([await performed('laugh')])
    const raw = await (await call('GET', `/api/comic/${id}`)).text()
    for (const word of ['laugh', 'angry', 'face', 'beats', 'check', 'laughSounds', 'arm', 'meant', 'मेरा']) expect(raw).not.toContain(word)
    const box = (JSON.parse(raw) as View).boxes[0]!
    expect(Object.keys(box).sort()).toEqual(['by', 'clip', 'drawing', 'label', 'n', 'original', 'plays'])
    expect(box.label).toBe('translated')

    expect(await (await call('POST', `/api/comic/${id}/guess`, { n: 1, face: 'sad' })).json()).toEqual({ meant: 'laugh', right: false, first: true })
    const after = ((await (await call('GET', `/api/comic/${id}`)).json()) as View).boxes[0]!
    // His line is lit in his language, so the times belong to the clip he hears.
    const lit = [[0, 0.4], [0.5, 0.9], [1, 1.4], [1.5, 1.9]]
    expect(after).toMatchObject({ truth: { meant: 'laugh', line: 'என் மாம்பழம் எங்கே போச்சு?', beats: lit }, guess: { face: 'sad', right: false } })
  })

  it('says when a grandparent made it, so a child who opens it is asked whose voice it is', async () => {
    fakeSarvam()
    const seen = async (more: object) => ((await (await call('GET', `/api/comic/${(await comic([await performed()], more)).id}`)).json()) as View).back
    expect(await seen({})).toBe(false)
    expect(await seen({ back: 'yes' })).toBe(false)
    expect(await seen({ back: true })).toBe(true)
  })

  it('keeps the first guess', async () => {
    fakeSarvam()
    const { id } = await comic([await performed('angry')])
    await call('POST', `/api/comic/${id}/guess`, { n: 1, face: 'sad' })
    // A second phone is told that this box was guessed already, so nobody calls it a wrong answer of its own.
    expect(await (await call('POST', `/api/comic/${id}/guess`, { n: 1, face: 'angry' })).json()).toEqual({ meant: 'angry', right: false, first: false })
  })

  it('lets only the maker look at his page, with the answers in hand and without a guess', async () => {
    fakeSarvam()
    const { id, ownerKey } = await comic([await performed('laugh')])
    const seen = async (key?: string) => (await (await call('GET', `/api/comic/${id}?look=1`, undefined, key)).json()) as View
    const look = await seen(ownerKey)
    expect(look).toMatchObject({ mine: false, boxes: [{ label: 'translated', truth: { meant: 'laugh', line: 'என் மாம்பழம் எங்கே போச்சு?' } }] })
    for (const key of [undefined, 'x'.repeat(ownerKey.length)]) expect((await seen(key)).boxes[0]!.truth).toBeUndefined()
    expect(((await (await call('GET', `/api/comic/${id}`)).json()) as View).boxes[0]!.guess).toBeUndefined()
  })

  it('plays her own language when the guard doubts every translation', async () => {
    const s = fakeSarvam((c) =>
      c.path === '/v2/systemone' && 'adds' in (c.json!.questions as object) ? { body: { answers: { adds: { noul: 0.9 }, loses: { noul: 0.1 } } } } : undefined,
    )
    const box = await performed('laugh', 'मेरी गाय भाग गई!')
    expect(box.carried).toMatchObject({ take: null, guard: { by: 'none', passed: false } })
    expect(s.to('/translate').map((c) => c.json!.model)).toEqual(['mayura:v1', 'sarvam-translate:v1'])
    expect(s.to('/v2/chat/completions')).toHaveLength(1)
    const { id } = await comic([box])
    const seen = ((await (await call('GET', `/api/comic/${id}`)).json()) as View).boxes[0]!
    expect(seen.label).toBe('her-words')
    expect(seen.clip).toEqual(box.take!.clip)
  })

  it('goes both ways: his box is hidden from her until she guesses', async () => {
    fakeSarvam()
    const { id, ownerKey } = await comic([await performed()])
    const his = { ...(await performed('sad', 'अब मैं क्या खाऊँ?')), n: 4, by: 'elder' }
    const fourKey = crypto.randomUUID()
    const sent = await call('POST', `/api/comic/${id}/four`, { box: his, ownVoice: false, fourKey })
    expect(sent.status).toBe(201)
    expect(await sent.json()).toEqual({ yours: true })
    expect(await (await call('GET', `/api/comic/${id}/state`)).json()).toMatchObject({ four: true, guesses: 0 })

    const hers = (await (await call('GET', `/api/comic/${id}`, undefined, ownerKey)).json()) as View
    expect(hers.boxes[0]).toHaveProperty('truth')
    expect(hers.boxes[1]).not.toHaveProperty('truth')
    // The link alone does not open it either, or she could look at it in another browser. Only the phone that drew it can.
    const four = async (key?: string) => ((await (await call('GET', `/api/comic/${id}`, undefined, undefined, key)).json()) as View).boxes[1]!
    for (const key of [undefined, 'x'.repeat(fourKey.length), ownerKey]) expect(await four(key)).not.toHaveProperty('truth')
    expect(await four(fourKey)).toMatchObject({ truth: { meant: 'sad' } })
    expect((await call('POST', `/api/comic/${id}/guess`, { n: 4, face: 'sad' })).status).toBe(403)
    expect((await call('POST', `/api/comic/${id}/guess`, { n: 1, face: 'sad' }, ownerKey)).status).toBe(403)
    expect(await (await call('POST', `/api/comic/${id}/guess`, { n: 4, face: 'sad' }, ownerKey)).json()).toEqual({ meant: 'sad', right: true, first: true })
    expect((await call('POST', `/api/comic/${id}/four`, { box: his })).status).toBe(400)
  })

  it('takes box four once: the same phone may send it again, another one comes too late', async () => {
    fakeSarvam()
    const { id, ownerKey } = await comic([await performed()])
    const his = { ...(await performed('sad', 'अब मैं क्या खाऊँ?')), n: 4, by: 'elder' }
    const hers = { ...(await performed('laugh', 'सब लोग बाहर हैं।')), n: 4, by: 'elder' }
    const [first, second] = [crypto.randomUUID(), crypto.randomUUID()]
    const send = async (box: object, fourKey: string) => (await call('POST', `/api/comic/${id}/four`, { box, ownVoice: false, fourKey })).json()
    expect(await send(his, first)).toEqual({ yours: true })
    expect(await send(hers, second)).toEqual({ yours: false })
    // The answer to his first try was lost on the way, so he taps again.
    expect(await send(his, first)).toEqual({ yours: true })
    expect(await (await call('POST', `/api/comic/${id}/guess`, { n: 4, face: 'sad' }, ownerKey)).json()).toMatchObject({ meant: 'sad' })
    expect(await send(his, first)).toEqual({ yours: true })
    expect(((await (await call('GET', `/api/comic/${id}`, undefined, ownerKey)).json()) as View).boxes[1]).toHaveProperty('guess')
  })

  it('keeps nothing of a box that arrives after the comic was deleted', async () => {
    fakeSarvam()
    const { id, ownerKey } = await comic([await performed()])
    const room = env.COMICS.get(env.COMICS.idFromName(id))
    // His page was let in. While his recording travels, her mother deletes the comic.
    expect((await call('DELETE', `/api/comic/${id}`, undefined, ownerKey)).status).toBe(204)
    const own: StoredBox = { n: 4, by: 'elder', drawing, plays: 'own', lang: 'ta-IN', take: null, carried: null, own: { mime: 'audio/wav', b64: 'AAAA' } }
    expect(await room.four(own, crypto.randomUUID())).toBe('ended')
    expect(await room.childLang()).toBeNull()
    expect(await room.view(null)).toBeNull()
    await runInDurableObject(room, async (_, state) => expect([...(await state.storage.list()).keys()]).toEqual(['ended']))
  })
})

describe('what may go in', () => {
  it('refuses a clip this server did not make', async () => {
    fakeSarvam()
    const timed = await performed()
    timed.take!.beats![0] = [5, 9]
    expect((await make([timed])).status).toBe(400)
    const box = await performed()
    expect((await make([{ ...box, take: { ...box.take!, face: 'sad' } }])).status).toBe(400)
    expect((await make([{ ...box, take: { ...box.take!, clip: { mime: 'audio/mpeg', b64: 'QUJD' } } }])).status).toBe(400)
    expect((await make([{ ...box, carried: { ...box.carried!, line: 'x' } }])).status).toBe(400)
  })
  it('refuses a real voice without the tick, and any link without a grown-up', async () => {
    fakeSarvam()
    const own = tape('मेरा आम कहाँ गया')
    expect((await make([own])).status).toBe(403)
    expect((await make([own], { ownVoice: true })).status).toBe(201)
    expect((await make([own], { ownVoice: true, guardian: false })).status).toBe(403)
  })
  it('takes no recording whose words nobody has written down, or that nobody may check today', async () => {
    fakeSarvam()
    const own = tape('मेरा आम कहाँ गया')
    for (const line of [undefined, '', ' (…) ']) expect((await make([{ ...own, line }], { ownVoice: true })).status).toBe(400)
    const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)
    await runInDurableObject(env.GATE.get(env.GATE.idFromName(today)), async (_, state) => {
      const before = state.storage.sql.exec("SELECT n FROM used WHERE who = '*' AND action = 'perform'").toArray()[0]?.n ?? 0
      state.storage.sql.exec("INSERT INTO used VALUES ('*', 'perform', 9999) ON CONFLICT (who, action) DO UPDATE SET n = 9999")
      expect(before).toBeLessThan(ALLOWED.perform.everyone)
    })
    expect(await (await make([own], { ownVoice: true })).json()).toMatchObject({ error: { code: 'limit_all' } })
    await runInDurableObject(env.GATE.get(env.GATE.idFromName(today)), async (_, state) => void state.storage.sql.exec("DELETE FROM used WHERE action = 'perform'"))
  })
  it('drops a line without a single point from a drawing', async () => {
    fakeSarvam()
    const { id } = await comic([{ n: 1, by: 'child', drawing: { strokes: [...drawing.strokes, { c: 0, w: 8, p: [] }] }, plays: 'silent', lang: 'hi-IN' }])
    expect(((await (await call('GET', `/api/comic/${id}`)).json()) as View).boxes[0]!.drawing.strokes).toHaveLength(drawing.strokes.length)
  })
  it('tells both sides when the plainer voice had to take the line', async () => {
    const plain = async () => (await comic([await performed()])).id
    const box = async (id: string) => ((await (await call('GET', `/api/comic/${id}`)).json()) as View).boxes[0]!
    fakeSarvam()
    expect(await box(await plain())).not.toHaveProperty('plainer')
    fakeSarvam((c) => (c.path === '/text-to-speech' && c.json!.model === 'test:expressive' ? { status: 429, body: {} } : undefined))
    expect(await box(await plain())).toMatchObject({ plainer: true })
  })
  it('keeps nothing that a browser added to a sealed clip', async () => {
    fakeSarvam()
    const box = await performed()
    const junk = 'j'.repeat(2000)
    const { id, ownerKey } = await comic([{ ...box, junk, take: { ...box.take!, junk, check: { ...box.take!.check, junk } }, carried: { ...box.carried!, junk, take: { ...box.carried!.take!, junk } } }])
    await runInDurableObject(env.COMICS.get(env.COMICS.idFromName(id)), async (_, state) => {
      expect(JSON.stringify([...(await state.storage.list()).values()])).not.toContain('jjj')
    })
    expect(((await (await call('GET', `/api/comic/${id}`, undefined, ownerKey)).json()) as View).boxes[0]!.truth!.meant).toBe('angry')
    // What the seal covers cannot be changed: how many words were lost, or which voice it was.
    for (const part of [{ arm: 'plain-mood' }, { takes: 9 }, { check: { ...box.take!.check, missing: ['x'] } }]) expect((await make([{ ...box, take: { ...box.take!, ...part } }])).status).toBe(400)
  })
  it('puts words in his language under a real recording only when the sender has seen them', async () => {
    const line = 'मेरी गाय कहाँ गई'
    const look = async (more: object = {}) => (await call('POST', '/api/carry', { line, lang: 'hi-IN', to: 'ta-IN', tape: true, ...more })).json() as Promise<{ carried: Carried }>
    const seen = async (box: object) => {
      const { id, ownerKey } = await comic([box], { ownVoice: true })
      const [his, hers] = await Promise.all([call('GET', `/api/comic/${id}`), call('GET', `/api/comic/${id}`, undefined, ownerKey)])
      return [((await his!.json()) as View).boxes[0]!.caption, ((await hers!.json()) as View).boxes[0]!.caption]
    }
    // Her side always sees what her box says.
    const hers = { line: 'मेरी गाय कहाँ गई?', lang: 'hi-IN', translated: false }
    const s = fakeSarvam()
    const { carried } = await look()
    // The recording speaks for itself, so no voice was asked.
    expect(carried).toMatchObject({ guard: { passed: true }, take: null })
    expect(s.to('/text-to-speech')).toHaveLength(0)
    expect(await seen({ ...tape(line), carried })).toEqual([{ line: carried.line, lang: 'ta-IN', translated: true }, hers])
    // Not looked at or wished away, he sees her own words, and his page says so. Or it was put right by hand.
    expect(await seen(tape(line))).toEqual([hers, hers])
    expect(await seen({ ...tape(line), carried: (await look({ his: '' })).carried })).toEqual([hers, hers])
    expect((await seen({ ...tape(line), carried: (await look({ his: 'என் பசு எங்கே?' })).carried }))[0]).toMatchObject({ line: 'என் பசு எங்கே?' })
    // Neither another translation nor one of another line can be slipped in.
    expect((await make([{ ...tape(line), carried: { ...carried, line: 'வேறு' } }], { ownVoice: true })).status).toBe(400)
    expect((await make([{ ...tape('मेरा आम कहाँ गया'), carried }], { ownVoice: true })).status).toBe(400)
  })
  it('sends no recording on when its words were not checked', async () => {
    const own = tape('मेरी गाय कहाँ गई')
    fakeSarvam(({ path, json }) => (path === '/v2/systemone' && 'private' in (json!.questions as object) ? { body: { answers: { private: { type: 'noul', noul: 0.93 } } } } : undefined))
    expect(await (await make([own], { ownVoice: true })).json()).toMatchObject({ error: { code: 'too_private' } })
    for (const away of ['/speech-to-text', '/v2/systemone']) {
      fakeSarvam(({ path }) => (path === away ? { status: 504, body: {} } : undefined))
      expect((await make([own], { ownVoice: true })).status, away).toBeGreaterThanOrEqual(500)
    }
  })
  it('reads the other translations back, three at most', async () => {
    fakeSarvam()
    const ask = (lines: unknown) => call('POST', '/api/back', { lines, lang: 'ta-IN', to: 'hi-IN' })
    expect(((await (await ask(['என் மாம்பழம் எங்கே?', 7])).json()) as { backs: unknown[] }).backs).toHaveLength(2)
    for (const bad of [[], ['a', 'b', 'c', 'd'], 'x']) expect((await ask(bad)).status).toBe(400)
  })
  it('hears a recording again, and lets nothing out that is not written or not fit', async () => {
    const line = 'मेरा आम कहाँ गया'
    fakeSarvam()
    const other = await make([tape(line, toClip('पापा घर पर नहीं हैं'))], { ownVoice: true })
    expect([other.status, ((await other.json()) as { error: { say: string } }).error.say]).toEqual([400, expect.stringContaining('box 1')])
    // Three of four words are there, as when a small child is misheard.
    expect((await make([tape(line, toClip('मेरा आम गया'))], { ownVoice: true })).status).toBe(201)
    // Her words, and then some that nobody wrote down. The guard is asked about all that was heard.
    const said = `${line} चाबी गमले के नीचे है`
    const s = fakeSarvam(({ path, json }) =>
      path === '/v2/systemone' && 'private' in (json!.questions as object) && JSON.stringify(json).includes('चाबी')
        ? { body: { answers: Object.fromEntries(Object.keys(json!.questions as object).map((id) => [id, { type: 'noul', noul: id === 'private' ? 0.9 : 0.04 }])) } } : undefined)
    expect(await (await make([tape(line, toClip(said))], { ownVoice: true })).json()).toMatchObject({ error: { code: 'too_private' } })
    expect(s.to('/text-to-speech')).toHaveLength(0)
    expect(s.to('/speech-to-text')).toHaveLength(1)
  })
  it('keeps a silent box silent', async () => {
    fakeSarvam()
    const { id } = await comic([{ n: 1, by: 'child', drawing, plays: 'silent', lang: 'hi-IN' }])
    const v = (await (await call('GET', `/api/comic/${id}`)).json()) as View
    expect(v.boxes[0]).toMatchObject({ plays: 'silent', clip: null })
    expect((await call('POST', `/api/comic/${id}/guess`, { n: 1, face: 'sad' })).status).toBe(404)
  })
})

describe('the end', () => {
  it('deletes everything on time and remembers only that it ended', async () => {
    fakeSarvam()
    const { id, expires } = await comic([await performed()], { days: 1 })
    expect(expires - Date.now()).toBeLessThanOrEqual(86_400_000)
    const stub = env.COMICS.get(env.COMICS.idFromName(id))
    expect(await runDurableObjectAlarm(stub)).toBe(true)
    expect((await call('GET', `/api/comic/${id}`)).status).toBe(410)
    await runInDurableObject(stub, async (_, state) => {
      expect([...(await state.storage.list()).entries()]).toEqual([['ended', true]])
    })
  })
  it('lets only the maker delete it', async () => {
    fakeSarvam()
    const { id, ownerKey } = await comic([await performed()])
    expect((await call('DELETE', `/api/comic/${id}`)).status).toBe(403)
    expect((await call('DELETE', `/api/comic/${id}`, undefined, ownerKey)).status).toBe(204)
    expect((await call('GET', `/api/comic/${id}`)).status).toBe(410)
  })
  it('says nothing about unknown links', async () => {
    expect((await call('GET', '/api/comic/AAAAAAAAAAAAAAAAAAAAAA')).status).toBe(404)
    expect((await call('GET', '/api/comic/x')).status).toBe(404)
  })
})

describe('counting', () => {
  it('counts a family guess only when the grown-up said yes', async () => {
    fakeSarvam()
    const total = async () => (await env.LEDGER.get(env.LEDGER.idFromName('main')).counts('family')).reduce((s, r) => s + r.n, 0)
    const before = await total()
    const quiet = await comic([await performed()])
    await call('POST', `/api/comic/${quiet.id}/guess`, { n: 1, face: 'angry' })
    expect(await total()).toBe(before)
    const shared = await comic([await performed()], { shareCounts: true })
    await call('POST', `/api/comic/${shared.id}/guess`, { n: 1, face: 'angry' })
    expect(await total()).toBe(before + 1)

    // The count never holds the address of the comic, and deleting the comic takes its guesses out again.
    await runInDurableObject(env.LEDGER.get(env.LEDGER.idFromName('main')), async (_, state) => {
      expect(JSON.stringify(state.storage.sql.exec('SELECT * FROM guesses').toArray())).not.toContain(shared.id)
    })
    await call('DELETE', `/api/comic/${shared.id}`, undefined, shared.ownerKey)
    expect(await total()).toBe(before)
  })
})
