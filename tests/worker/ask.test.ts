import { exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Asked, Trace } from '../../shared/types.ts'
import { fakeSarvam } from './fake-sarvam.ts'

let address = 0
const ask = (json: unknown) =>
  exports.default.fetch(
    new Request('https://td.test/api/ask', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `10.7.0.${address}` }, body: JSON.stringify(json) }),
  )
const told = { line: 'मेरा आम कहाँ गया?', face: 'angry' }
const story = { story: [told], lang: 'hi-IN', last: false }
const says = (question: string) => ({ body: { choices: [{ message: { content: JSON.stringify({ question }) } }] } })
const read = async (res: Response) => (await res.json()) as { asked: Asked | null; trace: Trace[] }

beforeEach(() => void address++)
afterEach(() => vi.unstubAllGlobals())

describe('Hunkara asks', () => {
  it('sends only the words, thinks without reasoning, and reads one question out', async () => {
    const s = fakeSarvam()
    const res = await ask(story)
    expect(res.status).toBe(200)
    const { asked, trace } = await read(res)
    expect(s.to('/v2/chat/completions')[0]!.json).toMatchObject({ model: 'sarvam-105b', reasoning_effort: null, messages: [{ role: 'system' }, { role: 'user', content: '{"story":[{"says":"मेरा आम कहाँ गया?","feeling":"angry"}]}' }] })
    expect(asked).toMatchObject({ line: 'हूँ! राजा ने आम कहाँ ढूँढा?', lang: 'hi-IN' })
    // The small sound at the front, and five words with their times.
    expect(asked!.beats).toHaveLength(6)
    expect(s.to('/text-to-speech')[0]!.json).toMatchObject({ model: 'bulbul:v4-flash', text: asked!.line })
    expect(trace.map((t) => t.who)).toEqual(['Hunkara', 'Pehredaar', 'Natak'])
  })

  it('throws a question away that tells her something, and tries once more', async () => {
    let n = 0
    const s = fakeSarvam((c) => {
      if (c.path === '/v2/chat/completions') return says(++n === 1 ? 'क्या बंदर आम ले गया?' : 'राजा अब कहाँ जाएगा?')
      if (c.path === '/v2/systemone' && JSON.stringify(c.json).includes('बंदर')) return { body: { answers: { tells: { noul: 0.9 }, closed: { noul: 0.9 }, unfit: { noul: 0 } } } }
      return undefined
    })
    const { asked } = await read(await ask(story))
    expect(asked!.line).toBe('हूँ! राजा अब कहाँ जाएगा?')
    expect(s.to('/v2/chat/completions')).toHaveLength(2)
    expect(s.to('/text-to-speech')).toHaveLength(1)
  })

  it.each([
    ['two sentences', 'राजा दुखी है। वह कहाँ गया?'],
    ['no question', 'राजा आम ढूँढता है'],
    ['the wrong language', 'What did the king do next?'],
    ['a stage direction', '<angry>राजा कहाँ गया?'],
    ['far too much', `${'राजा और '.repeat(12)}कहाँ गए?`],
  ])('never passes on %s', async (_, question) => {
    const s = fakeSarvam((c) => (c.path === '/v2/chat/completions' ? says(question) : undefined))
    expect((await read(await ask(story))).asked).toBeNull()
    expect(s.to('/v2/chat/completions')).toHaveLength(2)
    expect(s.to('/text-to-speech')).toHaveLength(0)
  })

  it('takes silence from the guard as a no', async () => {
    const s = fakeSarvam((c) => (c.path === '/v2/systemone' ? { body: { answers: { tells: { noul: 0.1 }, closed: null, yes_or_no: { noul: 0.1 }, unfit: { noul: 0.1 } } } } : undefined))
    expect((await read(await ask(story))).asked).toBeNull()
    expect(s.to('/text-to-speech')).toHaveLength(0)
  })

  it('asks nothing without a story, and stops at the day\'s limit', async () => {
    const s = fakeSarvam()
    for (const bad of [{ ...story, story: [] }, { ...story, story: [{ line: '   ' }] }, { ...story, lang: 'fr-FR' }, { ...story, story: Array(8).fill(told) }, { ...story, story: [null, 7] }, null]) expect((await ask(bad)).status).toBe(400)
    expect(s.calls).toHaveLength(0)
    for (let i = 0; i < 20; i++) expect((await ask(story)).status).toBe(200)
    expect((await ask(story)).status).toBe(429)
  })
})
