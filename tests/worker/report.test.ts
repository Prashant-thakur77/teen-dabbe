import { exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'
import type { ReportRow } from '../../worker/report.ts'

const call = (path: string, json?: unknown) =>
  exports.default.fetch(
    new Request(`https://td.test${path}`, {
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.9.0.1' },
      ...(json ? { method: 'POST', body: JSON.stringify(json) } : {}),
    }),
  )
const miss = { kind: 'feeling', face: 'sad', lang: 'ta-IN', voice: 'raja', arm: 'latest', take: 1, missing: 0, added: 0 }

describe('telling Sarvam what did not land', () => {
  it('keeps the face, language and voice, and drops anything else it is sent', async () => {
    expect((await call('/api/miss', { ...miss, line: 'मेरा राज़', who: 'Mithi', take: 400, missing: -3 })).status).toBe(204)
    const res = await call('/api/report.json')
    const text = await res.text()
    expect(text).not.toContain('राज़')
    expect(text).not.toContain('Mithi')
    const { rows } = JSON.parse(text) as { rows: ReportRow[] }
    expect(rows).toMatchObject([{ kind: 'feeling', source: 'maker', lang: 'ta-IN', face_meant: 'sad', take: 9, words_missing: 0, line: null }])
  })
  it('refuses a kind, a face or a voice it does not know', async () => {
    for (const bad of [{ kind: 'x' }, { face: 'calm' }, { voice: 'x' }, { arm: 'x' }]) expect((await call('/api/miss', { ...miss, ...bad })).status).toBe(400)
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
