import { afterEach, describe, expect, it, vi } from 'vitest'
import { dubhashiCarries, inHisLetters } from '../../worker/dubhashi.ts'
import { live } from '../../worker/sarvam.ts'
import { fakeSarvam, type Seen } from './fake-sarvam.ts'

const HERS = 'मेरी गाय कहाँ गई?'
const [LLM, MAYURA, OTHER] = ['என் பசு எங்கே போச்சு?', 'என் மாடு எங்கே போச்சு?', 'என் பசு எங்கே சென்றது?']
const ALL = { llm: LLM, mayura: MAYURA, other: OTHER }

/** What each of the three writes, and how much the guard doubts it. */
function stage(wrote: { llm?: string; mayura?: string; other?: string }, doubts: Record<string, number> = {}, said: (id: string, doubt: number) => number | null = (id, d) => (id === 'same' ? 1 - d : d)) {
  return fakeSarvam((c: Seen) => {
    if (c.path === '/translate' || c.path === '/v2/chat/completions') {
      const line = c.path !== '/translate' ? wrote.llm : String(c.json!.model).startsWith('mayura') ? wrote.mayura : wrote.other
      if (line === undefined) return { status: 504, body: {} }
      return { body: c.path === '/translate' ? { translated_text: line } : { choices: [{ message: { content: JSON.stringify({ translation: line }) } }] } }
    }
    if (c.path !== '/v2/systemone') return undefined
    const seen = JSON.stringify(c.json)
    const doubt = Object.entries(doubts).find(([line]) => seen.includes(line))?.[1] ?? 0.04
    return { body: { answers: Object.fromEntries(Object.keys(c.json!.questions as object).map((id) => [id, { noul: said(id, doubt) }])) } }
  })
}
const carries = (line = HERS) => dubhashiCarries(live('test-key'), line, 'hi-IN', 'ta-IN', 'raja')

afterEach(() => vi.unstubAllGlobals())

describe('Dubhashi', () => {
  it('asks three translators at once, for words as they are spoken and in his letters', async () => {
    const s = stage(ALL)
    const across = await carries()
    expect(s.to('/translate').map((c) => c.json!.model).sort()).toEqual(['mayura:v1', 'sarvam-translate:v1'])
    expect(s.to('/translate').find((c) => c.json!.model === 'mayura:v1')!.json).toMatchObject({ mode: 'classic-colloquial', output_script: 'fully-native' })
    const [rules, hers] = s.to('/v2/chat/completions')[0]!.json!.messages as { content: string }[]
    expect(rules!.content).toContain('from Hindi into Tamil')
    expect(JSON.parse(hers!.content)).toEqual({ line: HERS })
    expect(s.to('/v2/systemone')).toHaveLength(3)
    expect(across).toMatchObject({ line: LLM, guard: { by: 'sarvam-105b', passed: true } })
    expect(across.tried).toHaveLength(3)
  })
  it('takes the one in least doubt', async () => {
    stage(ALL, { [LLM]: 0.12, [MAYURA]: 0.03 })
    const across = await carries()
    expect(across).toMatchObject({ line: MAYURA, guard: { by: 'mayura' } })
    expect(across.trace.at(-1)).toMatchObject({ product: 'a rule in plain code', result: 'Mayura, in least doubt' })
  })
  it('lets another step in when one is stopped, silent, runs on, or writes in letters he cannot read', async () => {
    stage(ALL, { [LLM]: 0.9, [MAYURA]: 0.9 })
    expect((await carries()).line).toBe(OTHER)
    stage({ other: OTHER })
    expect((await carries()).line).toBe(OTHER)
    // Hindi that came back as Hindi has crossed nowhere.
    stage({ llm: HERS, mayura: MAYURA })
    expect((await carries()).line).toBe(MAYURA)
    const s = stage({ ...ALL, llm: 'என் cow எங்கே போச்சு?', mayura: 'என் cow எங்க?' })
    const across = await carries()
    expect(across.line).toBe(OTHER)
    expect(across.trace.map((t) => t.result).join()).toContain('not in his letters')
    expect(s.to('/v2/systemone'), 'nothing to compare for the first two').toHaveLength(1)
  })
  it('takes the average of five answers, and one that is missing for no answer', async () => {
    stage(ALL, {}, (id) => (id === 'same' ? 1 : id === 'act' ? 0.5 : 0))
    expect((await carries()).guard.doubt).toBeCloseTo(0.1)
    stage(ALL, {}, (id) => (id === 'act' ? null : id === 'same' ? 1 : 0))
    expect(await carries()).toMatchObject({ line: HERS, guard: { by: 'none', doubt: null } })
  })
  it('keeps her own language when all are in doubt or away', async () => {
    for (const s of [() => stage(ALL, { [LLM]: 0.9, [MAYURA]: 0.9, [OTHER]: 0.9 }), () => stage({})]) {
      s()
      expect(await carries()).toMatchObject({ line: HERS, guard: { by: 'none', passed: false } })
    }
  })
  it('leaves her an English word she used herself, and any letters for an English reader', () => {
    expect(inHisLetters('என் cow எங்கே?', 'मेरी cow कहाँ है?', 'ta-IN')).toBe(true)
    expect(inHisLetters('என் cow எங்கே?', HERS, 'ta-IN')).toBe(false)
    expect(inHisLetters('Where is my cow?', HERS, 'en-IN')).toBe(true)
  })
})
