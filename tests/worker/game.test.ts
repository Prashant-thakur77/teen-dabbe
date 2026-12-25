import { env, exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import { FITTING, NEUTRAL } from '../../shared/lines.ts'
import { FACES } from '../../shared/types.ts'
import type { GuessRow } from '../../worker/ledger.ts'
import { deal, panelClips, type SampleClip } from '../../worker/samples.ts'
import { hide, reveal } from '../../worker/seal.ts'

const clips: SampleClip[] = [
  ...FITTING.flatMap((l) => (['latest', 'flat'] as const).map((arm) => ({ line: l.id, set: 'fitting' as const, face: l.face, voice: l.voice, arm, file: `${l.id}${arm}`, standin: false }))),
  ...NEUTRAL.flatMap((l) => FACES.map((face) => ({ line: l.id, set: 'neutral' as const, face, voice: l.voice, arm: 'latest' as const, file: `${l.id}${face}`, standin: false }))),
]
const row = (more: Partial<GuessRow>): GuessRow => ({
  source: 'visitor', set: 'fitting', lang: 'hi-IN', voice: 'raja', arm: 'latest', meant: 'angry', heard: 'angry', heardMs: 2000, player: 'p1', round: crypto.randomUUID(), lineId: 'a1', ...more,
})

describe('dealing', () => {
  it('never repeats a line for one visitor and never uses the line shown on the home page', () => {
    const seen = new Set<string>()
    for (let c = deal(seen, [], Math.random, clips); c; c = deal(seen, [], Math.random, clips)) {
      expect(seen.has(c.line)).toBe(false)
      seen.add(c.line)
    }
    expect(seen.size).toBe(12 + 7)
    expect(seen.has('n1')).toBe(false)
  })
  it('plays fitting lines about equally each way', () => {
    let latest = 0
    let all = 0
    for (let i = 0; i < 6000; i++) {
      const c = deal(new Set(), [], Math.random, clips)!
      if (c.set !== 'fitting') continue
      all++
      if (c.arm === 'latest') latest++
    }
    expect(latest / all).toBeGreaterThan(0.47)
    expect(latest / all).toBeLessThan(0.53)
  })
  it('gives a seat twelve different lines', () => {
    const list = panelClips(3, Math.random, clips)
    expect(new Set(list.map((c) => c.line)).size).toBe(12)
    expect(list.filter((c) => c.arm === 'latest')).toHaveLength(6)
  })
})

describe('round tokens', () => {
  it('cannot be read or changed by the browser', async () => {
    const token = await hide('s', { clip: { face: 'angry', line: 'a1' } })
    expect(atob(token.replace(/-/g, '+').replace(/_/g, '/'))).not.toContain('angry')
    expect(await reveal('s', token)).toMatchObject({ clip: { face: 'angry' } })
    expect(await reveal('other', token)).toBeNull()
    expect(await reveal('s', `${token.slice(0, -2)}AA`)).toBeNull()
  })
})

describe('the ledger', () => {
  const ledger = (name: string) => env.LEDGER.get(env.LEDGER.idFromName(name))
  it('counts a round once and drops guesses that came too fast', async () => {
    const l = ledger('once')
    expect(await l.guess(row({ round: 'r1' }))).toBe(true)
    expect(await l.guess(row({ round: 'r1', heard: 'sad' }))).toBe(false)
    expect(await l.guess(row({ heardMs: 300 }))).toBe(false)
    expect(await l.counts('visitor')).toEqual([{ set: 'fitting', lang: 'hi-IN', voice: 'raja', arm: 'latest', meant: 'angry', heard: 'angry', n: 1 }])
  })
  it('counts a line once for each player, however often they come back', async () => {
    const l = ledger('many')
    expect(await l.guess(row({}))).toBe(true)
    expect(await l.guess(row({}))).toBe(false)
    expect(await l.guess(row({ lineId: 's1' }))).toBe(true)
    expect(await l.guess(row({ player: 'p2' }))).toBe(true)
  })
  it('gives nobody a deciding seat twice, not even in a later test', async () => {
    const l = ledger('later')
    expect(await l.sit('a', 'person-one-000000', true, true)).toBe(0)
    expect(await l.sit('b', 'person-one-000000', true, true)).toBe(1000)
  })
  it('lists the guesses that missed, without the listeners of the test', async () => {
    const l = ledger('wrong')
    await l.guess(row({}))
    await l.guess(row({ lineId: 's1', heard: 'sad' }))
    await l.guess(row({ source: 'panel', panel: 'a', seat: 0, heard: 'sad' }))
    expect(await l.wrong()).toMatchObject([{ source: 'visitor', lineId: 's1', meant: 'angry', heard: 'sad' }])
  })
  it('keeps the test and the visitors apart', async () => {
    const l = ledger('apart')
    await l.guess(row({}))
    await l.guess(row({ source: 'panel', panel: 'a', seat: 0 }))
    expect((await l.counts('visitor')).reduce((s, r) => s + r.n, 0)).toBe(1)
    expect((await l.counts('panel', 'a')).reduce((s, r) => s + r.n, 0)).toBe(1)
  })
  it('gives eligible listeners the lowest free seat and others a seat that never decides', async () => {
    const l = ledger('seats')
    expect(await l.sit('a', 'person-one-000000', true, true)).toBe(0)
    expect(await l.sit('a', 'person-two-000000', true, true)).toBe(1)
    expect(await l.sit('a', 'person-one-000000', true, true)).toBe(0)
    expect(await l.sit('a', 'no-hindi-00000000', false, true)).toBe(1000)
    expect(await l.sit('b', 'person-tre-000000', true, true)).toBe(0)
  })
})

describe('a round of the counted game', () => {
  const guess = async (round: string, heardMs: number) =>
    (await (await exports.default.fetch(new Request('https://td.test/api/sample/guess', { method: 'POST', headers: { 'cf-connecting-ip': '10.8.0.1' }, body: JSON.stringify({ round, face: 'angry', heardMs, player: 'one' }) }))).json()) as { counted: boolean }
  const round = (id: string, standin = false) => hide('test-round-secret', { id, clip: { ...clips[0], standin }, until: Date.now() + 60_000 })
  it('is used up by its first answer, so nobody can look first and guess afterwards', async () => {
    const token = await round('look-first')
    expect(await guess(token, 0)).toMatchObject({ counted: false })
    expect(await guess(token, 3000)).toMatchObject({ counted: false })
    expect(await guess(await round('listen-first'), 3000)).toMatchObject({ counted: true })
  })
})
