import { exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readHandwriting, live } from '../../worker/sarvam.ts'
import { fakeSarvam } from './fake-sarvam.ts'

let address = 0
beforeEach(() => void address++)
afterEach(() => vi.unstubAllGlobals())

const png = (size = 60) => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, ...new Uint8Array(size)])], 'x.png', { type: 'image/png' })
const send = (parts: Record<string, string | File>) => {
  const form = new FormData()
  for (const [k, v] of Object.entries(parts)) form.append(k, v)
  return exports.default.fetch(new Request('https://td.test/api/paper', { method: 'POST', body: form, headers: { 'cf-connecting-ip': `10.7.0.${address}` } }))
}
const block = (text: string, reading_order = 1, layout_tag = 'paragraph') => ({ text, reading_order, layout_tag })
const page = (filename: string, ...blocks: object[]) => ({ filename, pages: [{ page_num: 1, blocks }] })

/** A job that runs for a moment and then has these documents. */
const job = (documents: object[], states = ['pending', 'running', 'completed']) => {
  let asked = 0
  return fakeSarvam(({ path }) =>
    path.endsWith('/parse') ? { body: { job_id: 'job_1', status: 'pending', run_id: 'r' } }
    : path.endsWith('/status') ? { body: { status: states[Math.min(asked++, states.length - 1)] } }
    : path.endsWith('/results') ? { body: { job_id: 'job_1', documents } }
    : undefined,
  )
}

describe('reading the paper sheet', () => {
  it('sends each line as its own page and puts the words in the right box', async () => {
    // Sarvam may answer in any order.
    const s = job([page('line-3.png', block('टोपी में था!', 2), block('अरे, आम तो मेरी')), page('line-1.png', block('मेरा आम कहाँ गया?'))])
    const res = await send({ lang: 'hi-IN', 'line-1.png': png(), 'line-3.png': png() })
    expect(res.status).toBe(200)
    const { lines, trace } = (await res.json()) as { lines: string[]; trace: { who: string; result: string }[] }
    expect(lines).toEqual(['मेरा आम कहाँ गया?', '', 'अरे, आम तो मेरी टोपी में था!'])
    expect(trace[0]).toMatchObject({ who: 'Munshi', result: '2 of 2 lines read' })
    const { form } = s.to('/doc-ai/v1/job/parse')[0]!
    expect(form!.getAll('file').map((f) => (f as File).name)).toEqual(['line-1.png', 'line-3.png'])
    expect([form!.get('language'), form!.get('content_type'), form!.get('language_code')]).toEqual(['hi-IN', 'handwritten', null])
    expect(s.to('/doc-ai/v1/job/job_1/status')).toHaveLength(3)
  })

  it('does not take a description of a picture for her words', async () => {
    job([page('line-1.png', block('The image shows a scribble on lined paper.', 1, 'image'), block('राजा', 2))], ['completed'])
    const { lines } = (await (await send({ lang: 'hi-IN', 'line-1.png': png() })).json()) as { lines: string[] }
    expect(lines).toEqual(['राजा।', '', ''])
  })

  it('cleans what it reads like any other line', async () => {
    job([page('line-1.png', block('<table><tr><td>राजा [LAUGH]</td></tr></table>'))], ['completed'])
    const { lines } = (await (await send({ lang: 'hi-IN', 'line-1.png': png() })).json()) as { lines: string[] }
    expect(lines[0]).toBe('राजा।')
  })

  it.each([
    ['a job that fails', ['failed'], 503, 'voice_busy'],
    ['a job that is turned away', ['rejected'], 503, 'voice_busy'],
  ])('asks her grown-up to type after %s', async (_, states, status, code) => {
    job([], states)
    const res = await send({ lang: 'hi-IN', 'line-1.png': png() })
    expect(res.status).toBe(status)
    expect(await res.json()).toMatchObject({ error: { code, say: expect.stringContaining('Type the lines') } })
  })

  it('treats 401 as a bad key, as Document AI does', async () => {
    fakeSarvam(() => ({ status: 401, body: { error: { code: 'invalid_api_key' } } }))
    const res = await send({ lang: 'hi-IN', 'line-1.png': png() })
    expect(await res.json()).toMatchObject({ error: { code: 'voice_off' } })
  })

  it('gives up on a job that never ends', async () => {
    const s = job([], ['running'])
    await expect(readHandwriting(live('k'), [{ name: 'line-1.png', bytes: new Uint8Array(4) }], 'hi-IN', 5, 40)).rejects.toMatchObject({ code: 'timeout' })
    expect(s.to('/doc-ai/v1/job/job_1/results')).toHaveLength(0)
  })

  it('calls nobody for a sheet with no words, a file that is no picture, or one that is too big', async () => {
    const s = fakeSarvam()
    expect((await send({ lang: 'hi-IN' })).status).toBe(400)
    expect((await send({ lang: 'xx', 'line-1.png': png() })).status).toBe(400)
    expect((await send({ lang: 'hi-IN', 'line-1.png': new File(['hello, not a picture'], 'x.png') })).status).toBe(400)
    expect((await send({ lang: 'hi-IN', 'line-1.png': png(500_000) })).status).toBe(413)
    expect(s.calls).toHaveLength(0)
  })

  it('stops after six sheets a day', async () => {
    job([page('line-1.png', block('राजा'))], ['completed'])
    for (let i = 0; i < 6; i++) expect((await send({ lang: 'hi-IN', 'line-1.png': png() })).status).toBe(200)
    expect((await send({ lang: 'hi-IN', 'line-1.png': png() })).status).toBe(429)
  })
})
