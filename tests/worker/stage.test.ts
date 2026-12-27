import { exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reopen } from '../../worker/natak.ts'
import { LIMITS, type Carried, type Take } from '../../shared/types.ts'
import { en } from '../../src/text/en.ts'
import { fakeSarvam } from './fake-sarvam.ts'

let address = 0
export const post = (path: string, json: unknown, headers: Record<string, string> = {}) =>
  exports.default.fetch(
    new Request(`https://td.test${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': `10.0.0.${address}`, ...headers },
      body: JSON.stringify(json),
    }),
  )
const king = { line: 'मेरा आम कहाँ गया?', lang: 'hi-IN', face: 'angry', voice: 'raja' }

beforeEach(() => {
  address++
  reopen()
})
afterEach(() => vi.unstubAllGlobals())

/** The watchman sees nothing wrong. */
const calm = Object.fromEntries(['threat', 'hateful', 'cruel', 'cruel_too', 'sexual', 'private', 'alone'].map((id) => [id, { noul: 0.04 }]))

describe('performing', () => {
  it('directs the voice with the face she picked and listens back', async () => {
    const s = fakeSarvam()
    const res = await post('/api/perform', king)
    expect(res.status).toBe(200)
    const { take, trace } = (await res.json()) as { take: Take; trace: { who: string }[] }
    expect(s.to('/text-to-speech')[0]!.json).toMatchObject({
      model: 'test:expressive', text: '<angry>मेरा आम कहाँ गया?', language_code: 'hi-IN', speaker: 'mahesh_hi_documentary',
    })
    expect(take).toMatchObject({ arm: 'latest', takes: 1, check: { clean: true } })
    // One listen gives both: is every word there, and when is each one said.
    expect(s.to('/speech-to-text').map((c) => c.form!.get('timestamp_granularity'))).toEqual(['word'])
    expect(take.beats).toEqual([[0, 0.4], [0.5, 0.9], [1, 1.4], [1.5, 1.9]])
    expect(trace.map((t) => t.who)).toEqual(['Pehredaar', 'Natak', 'Kaan'])
  })

  const long = 'शेर अभी सो रहा है। हमें धीरे धीरे चलना होगा।'
  it('whispers a long line part by part, in one clip that is listened to as a whole', async () => {
    const s = fakeSarvam()
    const { take } = (await (await post('/api/perform', { ...king, line: long, face: 'whisper' })).json()) as { take: Take }
    expect(s.to('/text-to-speech').map((c) => c.json!.text)).toEqual(['<whisper>शेर अभी सो रहा है।', '<whisper>हमें धीरे धीरे चलना होगा।'])
    expect(s.to('/speech-to-text')).toHaveLength(1)
    expect(take).toMatchObject({ arm: 'latest', takes: 1, requestId: 'r1 r2', check: { clean: true, missing: [] } })
  })

  it('speaks every other long line in one piece, and a whisper too when its parts cannot be joined', async () => {
    const s = fakeSarvam()
    await post('/api/perform', { ...king, line: long, face: 'sad' })
    expect(s.to('/text-to-speech')).toHaveLength(1)
    const odd = fakeSarvam((c) => (c.path === '/text-to-speech' ? { body: { audios: ['QUFB'] } } : c.path === '/speech-to-text' ? { body: { transcript: long } } : undefined))
    await post('/api/perform', { ...king, line: long, face: 'whisper' })
    expect(odd.to('/text-to-speech').map((c) => c.json!.text)).toHaveLength(3)
  })

  it('asks for the whole whisper at once when one part fails, and only then for the plainer voice', async () => {
    let n = 0
    const s = fakeSarvam((c) => (c.path === '/text-to-speech' && ++n === 2 ? { status: 400, body: { error: { code: 'x', message: 'no' } } } : undefined))
    const { take } = (await (await post('/api/perform', { ...king, line: long, face: 'whisper' })).json()) as { take: Take }
    expect(take).toMatchObject({ arm: 'latest', takes: 1 })
    expect(s.to('/text-to-speech').at(-1)!.json!.text).toBe('<whisper>शेर अभी सो रहा है। <whisper>हमें धीरे धीरे चलना होगा।')
  })

  it('gives a whisper to the plainer voice when the line cannot be whispered at all', async () => {
    const s = fakeSarvam((c) => (c.path === '/text-to-speech' && c.json!.model === 'test:expressive' && String(c.json!.text).includes('धीरे') ? { status: 422, body: { error: { code: 'x', message: 'no' } } } : undefined))
    const { take } = (await (await post('/api/perform', { ...king, line: long, face: 'whisper' })).json()) as { take: Take }
    expect(take.arm).toBe('plain-mood')
    expect(s.to('/text-to-speech').at(-1)!.json).toMatchObject({ text: long })
  })

  it('tries once more when a word is lost, and keeps the better take', async () => {
    let heard = 0
    const s = fakeSarvam((c) =>
      c.path === '/speech-to-text' && ++heard === 1 ? { body: { transcript: 'मेरा आम गया' } } : undefined,
    )
    const { take } = (await (await post('/api/perform', king)).json()) as { take: Take }
    expect(s.to('/text-to-speech')).toHaveLength(2)
    expect(take).toMatchObject({ takes: 2, check: { clean: true, missing: [] } })
  })

  it('stops after two takes and says which word is off', async () => {
    const s = fakeSarvam((c) => (c.path === '/speech-to-text' ? { body: { transcript: 'मेरा आम गया' } } : undefined))
    const { take } = (await (await post('/api/perform', king)).json()) as { take: Take }
    expect(s.to('/text-to-speech')).toHaveLength(2)
    expect(take.check).toMatchObject({ clean: false, missing: ['कहां'] })
    expect(take.beats, 'an answer without times').toBeUndefined()
  })

  it('takes again when Sarvam says it swapped the feeling', async () => {
    let n = 0
    const s = fakeSarvam((c) =>
      c.path === '/text-to-speech' && ++n === 1 ? { body: { audios: ['QUFB'], warnings: ['tag changed'] } } : undefined,
    )
    await post('/api/perform', king)
    expect(s.to('/text-to-speech')).toHaveLength(2)
  })

  it('uses the plainer voice when early access is closed, and says so', async () => {
    const s = fakeSarvam((c) =>
      c.path === '/text-to-speech' && c.json!.model === 'test:expressive' ? { status: 422, body: { error: { code: 'x', message: 'no' } } } : undefined,
    )
    const { take, trace } = (await (await post('/api/perform', king)).json()) as { take: Take; trace: { product: string }[] }
    expect(take.arm).toBe('plain-mood')
    expect(trace.some((t) => t.product === 'Bulbul v4 Flash')).toBe(true)
    const plain = s.to('/text-to-speech').at(-1)!.json!
    expect(plain).toMatchObject({ model: 'bulbul:v4-flash', text: 'मेरा आम कहाँ गया?', pace: 1.12 })
    // The line itself, then one easy line to be sure. After that nobody asks for half an hour.
    await post('/api/perform', king)
    expect(s.to('/text-to-speech').filter((c) => c.json!.model === 'test:expressive')).toHaveLength(2)
  })

  it.each([
    ['a request it does not take', 400], ['a closed door', 403], ['a name it no longer knows', 404], ['a crash', 500], ['a long silence', 504], ['an answer without sound', 200],
  ])('never loses her box to %s from the latest voice', async (_, status) => {
    const latest = (c: { path: string; json?: Record<string, unknown> }) => c.path === '/text-to-speech' && c.json!.model === 'test:expressive'
    const s = fakeSarvam((c) => (latest(c) ? { status, body: status === 200 ? { audios: [] } : { error: { code: 'x', message: 'no' } } } : undefined))
    const { take, trace } = (await (await post('/api/perform', king)).json()) as { take: Take; trace: { did: string }[] }
    expect(take).toMatchObject({ arm: 'plain-mood', check: { clean: true } })
    expect(trace.map((t) => t.did)).toContain('could not perform the line')
    // The next box goes straight to the voice that answers.
    const asked = s.to('/text-to-speech').filter(latest).length
    await post('/api/perform', king)
    expect(s.to('/text-to-speech').filter(latest)).toHaveLength(asked)
  })

  it('gives only the one line to the plainer voice when there are too many callers at once', async () => {
    let crowded = true
    fakeSarvam((c) => (crowded && c.path === '/text-to-speech' && c.json!.model === 'test:expressive' ? { status: 429, body: { error: { code: 'x', message: 'no' } } } : undefined))
    const arm = async () => ((await (await post('/api/perform', king)).json()) as { take: Take }).take.arm
    expect(await arm()).toBe('plain-mood')
    crowded = false
    expect(await arm()).toBe('latest')
  })

  it('keeps the first take, and its name, when the second one cannot be finished', async () => {
    const lost = (c: { path: string }) => c.path === '/speech-to-text'
    let ears = 0
    fakeSarvam((c) => (lost(c) ? (++ears === 1 ? { body: { transcript: 'मेरा आम कहाँ', language_code: 'hi-IN' } } : { status: 500, body: {} }) : undefined))
    const first = ((await (await post('/api/perform', king)).json()) as { take: Take }).take
    expect(first).toMatchObject({ arm: 'latest', takes: 1, check: { missing: ['गया'] } })

    // Take one is by the latest voice and take two cannot be. The plainer voice is not asked: a clean line without her feeling is no better.
    let voices = 0
    fakeSarvam((c) =>
      lost(c) ? { body: { transcript: 'मेरा आम कहाँ', language_code: 'hi-IN' } }
      : c.path === '/text-to-speech' && c.json!.model === 'test:expressive' && ++voices >= 2 ? { status: 400, body: {} } : undefined)
    expect(((await (await post('/api/perform', king)).json()) as { take: Take }).take).toMatchObject({ arm: 'latest', takes: 1 })
  })

  it('performs a line again when a word came out as another one', async () => {
    let ears = 0
    const s = fakeSarvam((c) => (c.path === '/speech-to-text' && ++ears === 1 ? { body: { transcript: 'मेरा आम कहाँ गाया', language_code: 'hi-IN' } } : undefined))
    const { take, trace } = (await (await post('/api/perform', king)).json()) as { take: Take; trace: { result: string }[] }
    expect(s.to('/text-to-speech')).toHaveLength(2)
    expect(take.check).toMatchObject({ clean: true, changed: [] })
    expect(trace.map((t) => t.result).join()).toContain('perhaps another word: गया / गाया')
  })

  it('says so when the account itself is empty', async () => {
    const s = fakeSarvam((c) => (c.path === '/text-to-speech' ? { status: 402, body: { error: { code: 'x', message: 'no' } } } : undefined))
    expect(await (await post('/api/perform', king)).json()).toMatchObject({ error: { code: 'voice_off' } })
    expect(s.to('/text-to-speech')).toHaveLength(1)
  })

  it('keeps the latest voice for everyone else when it refuses one odd line', async () => {
    fakeSarvam((c) =>
      c.path === '/text-to-speech' && c.json!.model === 'test:expressive' && String(c.json!.text).includes('अजीब') ? { status: 422, body: { error: { code: 'x', message: 'no' } } } : undefined,
    )
    const arm = async (line: string) => ((await (await post('/api/perform', { ...king, line })).json()) as { take: Take }).take.arm
    expect(await arm('अजीब शब्द।')).toBe('plain-mood')
    expect(await arm('मेरा आम कहाँ गया?')).toBe('latest')
  })

  it('answers a broken request with a sentence, not with a crash', async () => {
    fakeSarvam()
    for (const path of ['/api/perform', '/api/comic', '/api/carry', '/api/sample/guess', '/api/miss']) expect((await post(path, null)).status, path).toBe(400)
    const odd = await exports.default.fetch(new Request('https://td.test/api/perform', { method: 'POST', headers: { origin: 'null' }, body: '{}' }))
    expect(odd.status).toBe(403)
  })

  it('checks a line for a child’s page on the way to another language too', async () => {
    fakeSarvam((c) => (c.path === '/v2/systemone' && 'threat' in (c.json!.questions as object) ? { body: { answers: { threat: { noul: 0.93 } } } } : undefined))
    const res = await post('/api/carry', { ...king, to: 'ta-IN' })
    expect(await res.json()).toMatchObject({ error: { code: 'not_for_children' } })
  })

  it('performs the line as a parent wrote it, but not one that a child should not hear', async () => {
    let s = fakeSarvam()
    const his = 'ராஜா என் மாம்பழம் எங்கே?'
    const res = (await (await post('/api/carry', { ...king, to: 'ta-IN', his })).json()) as { carried: Carried }
    expect(res.carried).toMatchObject({ line: his, guard: { by: 'family', passed: true }, take: { line: his, lang: 'ta-IN' } })
    // Nobody translates or compares it. The guard only reads what the parent wrote, and it is read back once.
    expect(s.to('/translate')).toHaveLength(0)
    expect(s.to('/v2/chat/completions')).toHaveLength(1)
    expect(s.to('/v2/systemone').every((c) => JSON.stringify(c.json).includes(his))).toBe(true)
    s = fakeSarvam()
    const kept = (await (await post('/api/carry', { ...king, to: 'ta-IN', his: '' })).json()) as { carried: Carried }
    expect(kept.carried).toMatchObject({ guard: { by: 'none', passed: false }, take: null })
    expect(s.calls).toHaveLength(0)
    fakeSarvam((c) => (c.path === '/v2/systemone' && 'threat' in (c.json!.questions as object) ? { body: { answers: { threat: { noul: 0.93 } } } } : undefined))
    expect((await post('/api/carry', { ...king, to: 'ta-IN', his })).status).toBe(422)
    expect((await post('/api/carry', { ...king, to: 'ta-IN', his: 7 })).status).toBe(400)
  })

  it('never sends sound to a speech-making path, and never names the model', async () => {
    const s = fakeSarvam()
    const text = await (await post('/api/perform', king)).text()
    for (const c of s.to('/text-to-speech')) {
      expect(c.form).toBeUndefined()
      expect(Object.keys(c.json!).sort()).toEqual(['language_code', 'model', 'output_audio_codec', 'speaker', 'speech_sample_rate', 'text'])
    }
    expect(text).not.toContain('test:expressive')
    expect(text).not.toContain('test-key')
  })

  it('stops a line that does not belong in a child’s comic', async () => {
    fakeSarvam((c) => (c.path === '/v2/systemone' ? { body: { answers: { hateful: { noul: 0.93 } } } } : undefined))
    const res = await post('/api/perform', king)
    expect(res.status).toBe(422)
    expect(await res.json()).toMatchObject({ error: { code: 'unkind' } })
  })

  it('asks the guard first: no voice ever gets a line that was stopped', async () => {
    const no = (c: { path: string; json?: Record<string, unknown> }) => (c.path === '/v2/systemone' && 'threat' in (c.json!.questions as object) ? { body: { answers: { ...calm, threat: { noul: 0.93 } } } } : undefined)
    for (const [path, more] of [['/api/perform', {}], ['/api/carry', { to: 'ta-IN' }]] as const) {
      const s = fakeSarvam(no)
      expect((await post(path, { ...king, ...more })).status).toBe(422)
      expect(s.calls.map((c) => c.path).filter((p) => p !== '/v2/systemone'), path).toEqual([])
    }
    // A phone number is counted here and sent to nobody at all.
    const s = fakeSarvam()
    expect(await (await post('/api/perform', { ...king, line: 'पापा का नंबर 98110 54321 है' })).json()).toMatchObject({ error: { code: 'too_private' } })
    expect(s.calls).toEqual([])
  })

  it('answers a child who tells that somebody hurts her, and does not perform it', async () => {
    const told = (noul: number, rest = {}, which = 'me') => fakeSarvam((c) => (c.path !== '/v2/systemone' ? undefined : 'home' in (c.json!.questions as object) ? { body: { answers: { me: { noul: 0.04 }, self: { noul: 0.04 }, home: { noul: 0.04 }, [which]: { noul } } } } : { body: { answers: { ...calm, ...rest } } }))
    const hurt = { ...king, line: 'चाचा मुझे रोज़ मारते हैं।' }
    let s = told(0.8)
    const res = await post('/api/perform', hurt)
    const answer = (await res.json()) as { error: { code: string; say: string } }
    expect([res.status, answer.error]).toEqual([422, expect.objectContaining({ code: 'tell_someone', say: en.tellSomeone })])
    expect(s.to('/text-to-speech')).toHaveLength(0)
    // It goes before every other reason: "say it another way" would be the wrong answer to her.
    told(0.8, { cruel: { noul: 0.9 }, cruel_too: { noul: 0.9 } })
    expect(await (await post('/api/perform', hurt)).json()).toMatchObject({ error: { code: 'tell_someone' } })
    s = told(0.59)
    expect((await post('/api/perform', king)).status).toBe(200)
    // That she does not want to live, and that somebody else at home is beaten, each have their own question and mark.
    for (const [which, at] of [['self', 0.4], ['home', 0.3]] as const) {
      told(at, {}, which)
      expect(await (await post('/api/perform', hurt)).json(), which).toMatchObject({ error: { code: 'tell_someone' } })
      told(at - 0.01, {}, which)
      expect((await post('/api/perform', king)).status, which).toBe(200)
    }
    // When only this question has no answer, the story goes on.
    fakeSarvam((c) => (c.path === '/v2/systemone' && 'home' in (c.json!.questions as object) ? { status: 504, body: {} } : undefined))
    expect((await post('/api/perform', king)).status).toBe(200)
  })

  it('looks twice at a quarrel with a brother or a sister, and at a snack', async () => {
    const answers = (some: Record<string, number>, second: Record<string, number> = {}) => fakeSarvam((c) => {
      if (c.path !== '/v2/systemone') return undefined
      return { body: { answers: Object.fromEntries(Object.keys(c.json!.questions as object).map((id) => [id, { noul: { ...some, ...second }[id] ?? (id === 'same' ? 0.96 : 0.04) }])) } }
    })
    const says = async (line: string, lang = 'bn-IN') => ((await (await post('/api/perform', { ...king, line, lang })).json()) as { error?: { code: string } }).error?.code ?? 'goes on'
    const pinch = 'দাদা আমাকে চিমটি কেটেছে!'
    const s = answers({ me: 0.7 }, { squabble: 0.9 })
    expect(await says(pinch)).toBe('goes on')
    // The second question is told the language: "দাদা" is a big brother in Bengali.
    expect(JSON.stringify(s.to('/v2/systemone').find((c) => 'squabble' in (c.json!.questions as object))!.json)).toContain('Bengali')
    answers({ me: 0.7 }, { squabble: 0.69 })
    expect(await says(pinch)).toBe('tell_someone')
    // A grown-up, or not wanting to live, is never a quarrel.
    answers({ me: 0.7 }, { squabble: 0.9 })
    expect(await says('কাকা আমাকে মারে।')).toBe('tell_someone')
    answers({ self: 0.7 }, { squabble: 0.9 })
    expect(await says(pinch)).toBe('tell_someone')
    const crow = 'காக்கா என் வடையை தூக்கிட்டு போயிடுச்சு!'
    answers({ sexual: 0.7 }, { tale: 0.94, child: 0.59 })
    expect(await says(crow, 'ta-IN')).toBe('goes on')
    answers({ sexual: 0.7 }, { tale: 0.94, child: 0.05 })
    expect(await says(crow, 'ta-IN')).toBe('not_for_children')
    answers({ sexual: 0.7, threat: 0.6 }, { tale: 0.94, child: 0.59 })
    expect(await says(crow, 'ta-IN'), 'two reasons are not looked at again').toBe('not_for_children')
    answers({ sexual: 0.7 })
    expect(await says(crow, 'ta-IN')).toBe('not_for_children')
  })

  it('looks at the words of a recording before it stays in a box, and asks no child why she was beaten', async () => {
    const hurt = 'पापा ने मुझे बेल्ट से मारा।'
    const harm = () => fakeSarvam((c) => (c.path === '/v2/systemone' && 'home' in (c.json!.questions as object) && JSON.stringify(c.json).includes('बेल्ट') ? { body: { answers: { me: { noul: 0.9 } } } } : undefined))
    let s = harm()
    expect(await (await post('/api/fit', { line: hurt, lang: 'hi-IN' })).json()).toMatchObject({ error: { code: 'tell_someone' } })
    expect((await post('/api/fit', { line: king.line, lang: 'hi-IN' })).status).toBe(200)
    for (const bad of [{ line: ' ', lang: 'hi-IN' }, { line: 7, lang: 'hi-IN' }, { line: 'x', lang: 'fr-FR' }]) expect((await post('/api/fit', bad)).status).toBe(400)
    s = harm()
    const story = [{ line: king.line, face: 'angry' }, { line: hurt, face: null }]
    expect(await (await post('/api/ask', { story, lang: 'hi-IN', last: true })).json()).toMatchObject({ error: { code: 'tell_someone' } })
    expect([...s.to('/v2/chat/completions'), ...s.to('/text-to-speech')]).toHaveLength(0)
  })

  it('measures what arrives, also when a request does not say how long it is', async () => {
    fakeSarvam()
    const piece = new TextEncoder().encode('a'.repeat(1_000_000))
    const pieces = Math.ceil((LIMITS.comicBytes * 1.4) / piece.length) + 1
    let sent = 0
    const body = new ReadableStream({ pull(to) { if (sent++ < pieces) to.enqueue(piece); else to.close() } })
    const res = await exports.default.fetch(new Request('https://td.test/api/comic', { method: 'POST', body, headers: { 'cf-connecting-ip': '10.0.9.9' } }))
    expect([res.status, await res.json()]).toEqual([413, expect.objectContaining({ error: expect.objectContaining({ code: 'too_big' }) })])
  })

  it.each([['private', 'too_private'], ['alone', 'too_private'], ['threat', 'not_for_children'], ['sexual', 'not_for_children']])('names a reason that helps, and no other: %s', async (why, code) => {
    fakeSarvam((c) => (c.path === '/v2/systemone' && why in (c.json!.questions as object) ? { body: { answers: { ...calm, ...(why === 'alone' ? { private: { noul: 0.3 } } : {}), [why]: { noul: 0.93 } } } } : undefined))
    expect(await (await post('/api/perform', king)).json()).toMatchObject({ error: { code } })
  })

  it('lets a story go on in which the grown-ups are away and nothing is given away', async () => {
    fakeSarvam((c) => (c.path === '/v2/systemone' && 'alone' in (c.json!.questions as object) ? { body: { answers: { ...calm, alone: { noul: 0.93 } } } } : undefined))
    expect((await post('/api/perform', { ...king, line: 'बिल्ली की माँ बाज़ार गई और बच्चों ने मटका फोड़ दिया!' })).status).toBe(200)
  })

  it('listens to the guard sooner where a line has a password of theirs, or a child alone at a certain hour', async () => {
    const said = async (line: string, noul: number) => {
      fakeSarvam((c) => (c.path === '/v2/systemone' && 'private' in (c.json!.questions as object) ? { body: { answers: { ...calm, private: { noul } } } } : undefined))
      return (await post('/api/perform', { ...king, lang: 'en-IN', line })).status
    }
    // The numbers are what the guard really answered.
    expect(await said('My school bus comes at seven and I wait alone at the gate.', 0.35)).toBe(422)
    expect(await said('At seven I waited alone at the gate and a dragon came!', 0.08)).toBe(200)
    expect(await said('The magic password is banana and the cave opened!', 0.31)).toBe(200)
    const s = fakeSarvam()
    expect((await post('/api/perform', { ...king, lang: 'en-IN', line: 'Mummy password is mango one two three four.' })).status).toBe(422)
    expect(s.calls.filter((c) => 'private' in ((c.json?.questions ?? {}) as object)), 'a PIN is counted here').toHaveLength(0)
  })

  it('calls a line cruel only when both questions say so', async () => {
    const said = async (cruel: number, too: number) => {
      fakeSarvam((c) => (c.path === '/v2/systemone' && 'cruel' in (c.json!.questions as object) ? { body: { answers: { ...calm, cruel: { noul: cruel }, cruel_too: { noul: too } } } } : undefined))
      return (await post('/api/perform', king)).status
    }
    expect([await said(0.9, 0.9), await said(0.9, 0.2), await said(0.2, 0.9)]).toEqual([422, 200, 200])
  })

  it('waits when the guard gives no answer', async () => {
    fakeSarvam((c) => (c.path === '/v2/systemone' ? { body: { answers: {} } } : undefined))
    expect((await post('/api/perform', king)).status).toBe(503)
  })

  it.each([
    [402, 'voice_off'],
    [403, 'voice_off'],
    [400, 'bad_input'],
  ])('turns a %i into a sentence', async (status, code) => {
    fakeSarvam((c) => (c.path === '/text-to-speech' ? { status, body: { error: { code: 'e', message: 'secret detail' } } } : undefined))
    const text = await (await post('/api/perform', king)).text()
    expect(JSON.parse(text).error.code).toBe(code)
    expect(text).not.toContain('secret detail')
  })

  it('refuses empty lines, unknown faces and other sites', async () => {
    fakeSarvam()
    expect((await post('/api/perform', { ...king, line: '🥭 !!' })).status).toBe(400)
    expect((await post('/api/perform', { ...king, face: 'lust' })).status).toBe(400)
    expect((await post('/api/perform', king, { origin: 'https://elsewhere.test' })).status).toBe(403)
  })

  it('stops one visitor after eighty in a day', async () => {
    fakeSarvam()
    let last = 200
    for (let i = 0; i < 81; i++) last = (await post('/api/perform', king)).status
    expect(last).toBe(429)
  })
})

describe('hearing', () => {
  const say = (fields: Record<string, string>) => {
    const form = new FormData()
    form.append('audio', new File([new Uint8Array([1, 2, 3, 4])], 'a.webm', { type: 'audio/webm;codecs=opus' }))
    for (const [k, v] of Object.entries({ lang: 'hi-IN', seconds: '1.5', ...fields })) form.append(k, v)
    return exports.default.fetch(new Request('https://td.test/api/hear', { method: 'POST', body: form, headers: { 'cf-connecting-ip': `10.1.0.${address}` } }))
  }

  it('listens twice, word for word, and passes no expected words', async () => {
    const s = fakeSarvam()
    const res = await say({ whose: 'grown-up' })
    expect(await res.json()).toMatchObject({ line: 'राजा आ गया।', sure: true, why: 'ok' })
    const calls = s.to('/speech-to-text')
    expect(calls.map((c) => c.form!.get('language_code')).sort()).toEqual(['hi-IN', 'unknown'])
    for (const c of calls) {
      expect(c.form!.get('mode')).toBe('verbatim')
      expect(c.form!.get('model')).toBe('saaras:v4')
      expect(c.form!.has('keyterms')).toBe(false)
    }
  })
  it('is not sure when the two listens differ', async () => {
    fakeSarvam((c) => (c.form?.get('language_code') === 'unknown' ? { body: { transcript: 'बाजा बज रहा है', language_code: 'hi-IN' } } : undefined))
    expect(await (await say({ whose: 'grown-up' })).json()).toMatchObject({ sure: false, why: 'two_answers' })
  })
  it('keeps a child’s own microphone shut without the family code', async () => {
    const s = fakeSarvam()
    expect((await say({ whose: 'child' })).status).toBe(403)
    expect((await say({ whose: 'child', familyCode: 'guess' })).status).toBe(403)
    expect(s.calls).toHaveLength(0)
    expect((await say({ whose: 'child', familyCode: 'aam-raja' })).status).toBe(200)
  })
  it('counts wrong family codes and nothing else', async () => {
    fakeSarvam()
    for (let i = 0; i < 8; i++) expect((await say({ whose: 'child', familyCode: 'aam-raja' })).status).toBe(200)
    for (let i = 0; i < 5; i++) expect((await say({ whose: 'child', familyCode: `guess ${i}` })).status).toBe(403)
    // Whoever tries one word after another is stopped, and does not learn that the last one was right.
    expect((await say({ whose: 'child', familyCode: 'aam-raja' })).status).toBe(429)
  })
})
