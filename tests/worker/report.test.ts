import { exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReportRow } from '../../worker/report.ts'
import { fakeSarvam } from './fake-sarvam.ts'

const call = (path: string, json?: unknown) =>
  exports.default.fetch(
    new Request(`https://td.test${path}`, {
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.9.0.1' },
      ...(json ? { method: 'POST', body: JSON.stringify(json) } : {}),
    }),
  )
/** Only a line that was really performed here comes with a proof. */
const proof = async (): Promise<string> =>
  ((await (await call('/api/perform', { line: 'मेरा आम कहाँ गया?', lang: 'hi-IN', face: 'sad', voice: 'raja' })).json()) as { proof: string }).proof

afterEach(() => vi.unstubAllGlobals())

describe('telling Sarvam what did not land', () => {
  it('keeps the face, language and voice, and drops anything else it is sent', async () => {
    fakeSarvam()
    const real = { kind: 'feeling', take: 400, proof: await proof() }
    expect((await call('/api/miss', { ...real, face: 'angry', line: 'मेरा राज़', who: 'Mithi', missing: 7 })).status).toBe(204)
    // The same performance is told of once.
    expect((await call('/api/miss', real)).status).toBe(204)
    const res = await call('/api/report.json')
    const text = await res.text()
    expect(text).not.toContain('राज़')
    expect(text).not.toContain('Mithi')
    const rows = (JSON.parse(text) as { rows: ReportRow[] }).rows.filter((r) => r.source === 'maker')
    expect(rows).toHaveLength(1)
    expect(rows).toMatchObject([{ kind: 'feeling', source: 'maker', lang: 'hi-IN', face_meant: 'sad', take: 9, words_missing: 0, line: null }])
  })
  it('takes no row that somebody made up', async () => {
    fakeSarvam()
    const real = await proof()
    const row = { face: 'sad', lang: 'hi-IN', voice: 'raja', arm: 'latest', missing: 0, added: 0 }
    for (const bad of [{ kind: 'x', proof: real }, { kind: 'word', ...row }, { kind: 'word', proof: `${real.slice(0, -2)}AA` }, { kind: 'word', proof: 'x' }]) expect((await call('/api/miss', { take: 1, ...bad })).status).toBe(400)
  })
  it('gives the same rows as a spreadsheet', async () => {
    const res = await call('/api/report.csv')
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toContain('teen-dabbe-report.csv')
  })
  it('answers with live counts, kept apart by where they came from', async () => {
    const res = await call('/api/results')
    expect(res.headers.get('cache-control')).toBe('public, max-age=30')
    expect(await res.json()).toMatchObject({ visitors: [], family: [] })
  })
})
