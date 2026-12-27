import { vi } from 'vitest'

export type Seen = { path: string; json?: Record<string, unknown>; form?: FormData }
type Answer = { status?: number; body: unknown; headers?: Record<string, string> }
type Rule = (call: Seen) => Answer | undefined

/** The first four bytes of a real clip. Its words come after them. */
const HEAD = [0xff, 0xf3, 0xc4, 0xc4]
export const toClip = (text: string) => btoa(String.fromCharCode(...HEAD, ...new TextEncoder().encode(text)))
const wordsOf = (clip: Uint8Array): string => {
  const starts = [...clip.keys()].filter((i) => HEAD.every((b, k) => clip[i + k] === b))
  return starts.map((from, i) => new TextDecoder().decode(clip.subarray(from + HEAD.length, starts[i + 1]))).join(' ')
}

/** Stands in for api.sarvam.ai. Every clip it makes carries its words, and the ear reads them back. */
export function fakeSarvam(rule: Rule = () => undefined) {
  const calls: Seen[] = []
  let n = 0
  vi.stubGlobal('fetch', async (input: string, init: RequestInit) => {
    const path = new URL(input).pathname
    const call: Seen = { path }
    if (init.body instanceof FormData) call.form = init.body
    else if (init.body) call.json = JSON.parse(String(init.body))
    calls.push(call)
    const reply = (a: Answer) => new Response(JSON.stringify(a.body), { status: a.status ?? 200, headers: a.headers })
    const special = rule(call)
    if (special) return reply(special)
    if (path === '/text-to-speech') {
      return reply({ body: { request_id: `r${++n}`, audios: [toClip(String(call.json!.text).replace(/<[^>]*>|\[[^\]]*\]/g, '').trim())] } })
    }
    if (path === '/speech-to-text') {
      const bytes = new Uint8Array(await (call.form!.get('file') as File).arrayBuffer())
      const text = wordsOf(bytes) || 'राजा आ गया'
      // Half a second for each word, as Sarvam answers when times are asked for.
      const words = call.form!.get('timestamp_granularity') === 'word' ? { words: text.split(/\s+/).map((t, i) => ({ text: t, start: i / 2, end: i / 2 + 0.4 })) } : {}
      return reply({ body: { transcript: text, language_code: 'hi-IN', language_probability: 0.97, ...words } })
    }
    if (path === '/translate') return reply({ body: { translated_text: 'என் மாம்பழம் எங்கே போனது?' } })
    // Read back into her language.
    if (path === '/v2/chat/completions' && JSON.stringify(call.json).includes('into Hindi')) return reply({ body: { choices: [{ message: { content: '{"translation":"मेरा आम कहाँ गया?"}' } }] } })
    if (path === '/v2/chat/completions' && 'line' in JSON.parse((call.json!.messages as { content: string }[])[1]!.content)) return reply({ body: { choices: [{ message: { content: '{"translation":"என் மாம்பழம் எங்கே போனது?"}' } }] } })
    if (path === '/v2/chat/completions') return reply({ body: { choices: [{ message: { content: '{"questions":["राजा ने आम कहाँ ढूँढा?"]}' } }] } })
    if (path === '/v2/systemone') {
      const answers = Object.fromEntries(Object.keys(call.json!.questions as object).map((id) => [id, { type: 'noul', noul: id === 'same' || id === 'sense' || /^w\d$/.test(id) ? 0.96 : 0.04 }]))
      return reply({ body: { answers } })
    }
    return reply({ status: 404, body: {} })
  })
  return { calls, to: (path: string) => calls.filter((c) => c.path === path) }
}
