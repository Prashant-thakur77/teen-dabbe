import { en } from '../../src/text/en.ts'
import { ta } from '../../src/text/ta.ts'
import { createExecutionContext, env } from 'cloudflare:test'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HOME } from '../../shared/lines.ts'
import { FIRST_END, FIRST_START } from '../../shared/pages.ts'
import type { View } from '../../shared/types.ts'
import app from '../../worker/index.ts'
import type { Env } from '../../worker/env.ts'

/** The test brings its own list of clips, so it does not depend on which ones are on this computer. */
const files = vi.hoisted(() => Object.fromEntries(['h1', 'h2', 'h3'].flatMap((id) => ['', '-en', '-ta'].map((tail) => [`${id}${tail}`, `/sample/home/${id}${tail}.mp3`]))))
vi.mock('../../shared/home-clips.json', () => ({ default: { standin: false, files } }))
/** Each stored clip holds its own path, so a test can tell which one is played. */
const ASSETS = {
  fetch: async (url: Request | string) => {
    const path = new URL(String(url)).pathname
    return Object.values(files).includes(path) ? new Response(path, { headers: { 'content-type': 'audio/mpeg' } }) : new Response('<html>', { headers: { 'content-type': 'text/html' } })
  },
}
const call = (method: string, path: string, json?: unknown, key?: string, more: Partial<Env> = { ASSETS }) =>
  app.fetch(
    new Request(`https://td.test${path}`, { method, headers: { 'cf-connecting-ip': '10.9.0.1', ...(key ? { 'x-owner-key': key } : {}) }, ...(json ? { body: JSON.stringify(json) } : {}) }),
    { ...(env as unknown as Env), ...more },
    createExecutionContext(),
  )
const heard = (v: View) => v.boxes.map((b) => atob(b.clip!.b64))

afterEach(() => vi.unstubAllGlobals())

describe('the sample comic', () => {
  it('can be read in three languages and never calls Sarvam', async () => {
    const network = vi.fn()
    vi.stubGlobal('fetch', network)
    for (const [to, tail] of [['en-IN', '-en'], ['ta-IN', '-ta'], ['hi-IN', '']] as const) {
      const res = await call('POST', '/api/comic/sample', { to })
      expect(res.status).toBe(201)
      const { id, ownerKey, expires } = (await res.json()) as { id: string; ownerKey: string; expires: number }
      expect(expires - Date.now()).toBeLessThanOrEqual(86_400_000)

      const his = (await (await call('GET', `/api/comic/${id}`)).json()) as View
      expect(heard(his)).toEqual(HOME.map((b) => files[`${b.id}${tail}`]))
      expect(his.boxes.every((b) => !b.truth)).toBe(true)
      const hers = (await (await call('GET', `/api/comic/${id}`, undefined, ownerKey)).json()) as View
      expect(heard(hers)).toEqual(HOME.map((b) => files[b.id]))
      expect(hers.boxes.map((b) => b.truth?.meant)).toEqual(HOME.map((b) => b.face))
    }
    expect(network).not.toHaveBeenCalled()
  })
  it('takes no other language, and says so when the clips are not there', async () => {
    expect((await call('POST', '/api/comic/sample', { to: 'bn-IN' })).status).toBe(400)
    const none = { ASSETS: { fetch: async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }) } }
    const res = await call('POST', '/api/comic/sample', { to: 'en-IN' }, undefined, none)
    expect(await res.json()).toMatchObject({ error: { code: 'voice_off' } })
  })
  it('greets in the language of the one who gets the link, and gives nothing away', async () => {
    const html = '<title>x</title><meta name="description" content="a"><meta property="og:title" content="Teen Dabbe: b" /><meta property="og:description" content="Mithi" /><meta property="og:image" content="https://x.test/share.png" /><meta property="og:image:alt" content="the king" />'
    const page = { ASSETS: { fetch: async () => new Response(html, { headers: { 'content-type': 'text/html' } }) } }
    const { id } = (await (await call('POST', '/api/comic/sample', { to: 'ta-IN' })).json()) as { id: string }
    const res = await call('GET', `/c/${id}`, undefined, undefined, page)
    const sent = await res.text()
    expect(sent).toContain(`<meta property="og:title" content="${ta.hello}" />`)
    expect(sent).toContain(`<meta property="og:description" content="${ta.which}" />`)
    expect(sent).toMatch(/og:image" content="https?:\/\/[^"]+\/share-comic\.png"/)
    expect(sent).not.toMatch(/Mithi|king/)
    expect(res.headers.get('x-robots-tag')).toBe('noindex')

    const unknown = await call('GET', '/c/aaaaaaaaaaaaaaaaaaaaaa', undefined, undefined, page)
    expect(unknown.status).toBe(404)
    expect(await unknown.text()).toContain(`content="${en.hello}"`)
  })
  it.each([['/make', 200], ['/paper', 200], ['/results', 200], ['/try', 200], ['/listen/a', 200], ['/nowhere', 404], ['/make/more', 404], ['/wp-admin.php', 404]])('answers %s with %i', async (path, status) => {
    const page = { ASSETS: { fetch: async () => new Response(`<div id="app">${FIRST_START}<h1>Mithi</h1>${FIRST_END}</div>`, { headers: { 'content-type': 'text/html' } }) } }
    const res = await call('GET', path, undefined, undefined, page)
    expect(res.status).toBe(status)
    // What the file shows before its script has loaded belongs to the home page alone.
    expect(await res.text()).toBe('<div id="app"></div>')
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'")
  })
})
