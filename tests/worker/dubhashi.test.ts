import { afterEach, describe, expect, it, vi } from 'vitest'
import { inHisLetters } from '../../shared/languages.ts'
import { asTheFamilySays, dubhashiCarries, readBack, theOthers, unsureIn } from '../../worker/dubhashi.ts'
import { live } from '../../worker/sarvam.ts'
import { fakeSarvam, type Seen } from './fake-sarvam.ts'

const HERS = 'मेरी गाय कहाँ गई?'
const [LLM, MAYURA, OTHER] = ['என் பசு எங்கே போச்சு?', 'என் மாடு எங்கே போச்சு?', 'என் பசு எங்கே சென்றது?']
const ALL = { llm: LLM, mayura: MAYURA, other: OTHER }

/** What each of the three writes, and how much the guard doubts it. */
function stage(wrote: { llm?: string; mayura?: string; other?: string }, doubts: Record<string, number> = {}, said: (id: string, doubt: number) => number | null = (id, d) => (id === 'same' ? 1 - d : d), /** How well a word that only one of them wrote is known. */ known = 0.96) {
  return fakeSarvam((c: Seen) => {
    if (c.path === '/translate' || c.path === '/v2/chat/completions') {
      const line = c.path !== '/translate' ? wrote.llm : String(c.json!.model).startsWith('mayura') ? wrote.mayura : wrote.other
      if (line === undefined) return { status: 504, body: {} }
      return { body: c.path === '/translate' ? { translated_text: line } : { choices: [{ message: { content: JSON.stringify({ translation: line }) } }] } }
    }
    if (c.path !== '/v2/systemone') return undefined
    const seen = JSON.stringify(c.json)
    const doubt = Object.entries(doubts).find(([line]) => seen.includes(line))?.[1] ?? 0.04
    return { body: { answers: Object.fromEntries(Object.keys(c.json!.questions as object).map((id) => [id, { noul: /^w\d$/.test(id) ? known : said(id, doubt) }])) } }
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
    expect(s.to('/v2/systemone').filter((c) => 'adds' in (c.json!.questions as object))).toHaveLength(3)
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
  it('puts a line that came in English letters into his, and compares it like any other', async () => {
    const own = fakeSarvam((c) => {
      if (c.path === '/transliterate') return { body: { transliterated_text: LLM } }
      if (c.path === '/v2/chat/completions') return { body: { choices: [{ message: { content: '{"translation":"En pasu enge pochu?"}' } }] } }
      return c.path === '/translate' ? { status: 504, body: {} } : undefined
    })
    const across = await carries()
    expect(across).toMatchObject({ line: LLM, guard: { by: 'sarvam-105b', passed: true } })
    expect(own.to('/transliterate')[0]!.json).toMatchObject({ target_language_code: 'ta-IN' })
    expect(JSON.stringify(own.to('/v2/systemone')[0]!.json)).toContain(LLM)
    expect(across.trace.some((x) => x.product === 'Transliterate')).toBe(true)
  })
  it('reads his line back into her language, and says nothing when that fails', async () => {
    const s = stage({ llm: 'मेरी गाय कहाँ चली गई?' })
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN')).toBe('मेरी गाय कहाँ चली गई?')
    expect((s.to('/v2/chat/completions')[0]!.json!.messages as { content: string }[])[0]!.content).toContain('from Tamil into Hindi')
    stage({ llm: LLM })
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN'), 'Tamil is no answer in Hindi').toBeUndefined()
    // The next time it may well work.
    let n = 0
    fakeSarvam((c) => (c.path === '/v2/chat/completions' ? { body: { choices: [{ message: { content: ++n === 1 ? '{"trans' : '{"translation":"मेरी गाय कहाँ चली गई?"}' } }] } } : undefined))
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN')).toBe('मेरी गाय कहाँ चली गई?')
    // What stands in no line of his is made up: a doubtful guard, or somebody of the family who is new.
    const made = stage({ llm: 'छोटे चूहे, तुम कहाँ जा रहे हो?' }, { चूहे: 0.9 })
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN')).toBeUndefined()
    expect(made.to('/v2/chat/completions').map((c) => c.json!.model), 'somebody else is asked once').toEqual(['sarvam-105b', 'gemma4'])
    stage({ llm: 'मेरी दादी की गाय कहाँ गई?' })
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN')).toBeUndefined()
    fakeSarvam((c) => (c.path === '/v2/systemone' ? { status: 504, body: {} } : undefined))
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN'), 'no answer is no yes').toBeUndefined()
    const away = stage({})
    expect(await readBack(live('test-key'), LLM, 'ta-IN', 'hi-IN')).toBeUndefined()
    away.calls.length = 0
    expect(await readBack(live('test-key'), undefined, 'ta-IN', 'hi-IN')).toBeUndefined()
    expect(away.calls).toHaveLength(0)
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
  it('asks about a word that only one of them copied, and moves that line behind the others', async () => {
    // "முர்கி" is the Hindi word for a hen in Tamil letters.
    const hen = 'मुर्गी नाचने लगी।'
    const copied = 'முர்கி ஆட ஆரம்பிச்சுது.'
    const real = 'கோழி ஆட ஆரம்பிச்சுது.'
    const odd = (id: string, d: number) => (id === 'word' ? 0.1 : id === 'free' ? 0.1 : id === 'same' ? 1 - d : d)
    const s = stage({ llm: copied, mayura: real, other: real }, { [copied]: 0.02 }, odd)
    const across = await carries(hen)
    expect(across).toMatchObject({ line: real, guard: { by: 'mayura' } })
    expect(s.to('/v2/systemone').filter((c) => 'word' in (c.json!.questions as object))).toHaveLength(1)
    expect(across.trace.map((t) => t.result)).toContain('not "முர்கி"')
    // Alone it may still cross, because the answer about one word is often wrong. Two such words stop it.
    stage({ llm: copied }, {}, odd)
    const only = await carries(hen)
    expect([only.line, unsureIn(only)]).toEqual([copied, { unsure: ['मुर्गी'] }])
    stage({ llm: 'முர்கி நாச்னே லகி.' }, {}, odd)
    expect(await carries(hen)).toMatchObject({ line: hen, guard: { by: 'none' } })
    // What two of them wrote is taken for a word of his.
    const both = stage({ llm: copied, mayura: copied }, {}, odd)
    expect((await carries(hen)).line).toBe(copied)
    expect(both.to('/v2/systemone')).toHaveLength(2)
  })
  it('stops a line that is mostly her own words in his letters, however sure the guard is', async () => {
    // Seen on the page: Marathi in Kannada letters, and garbled. The guard found it to be the same.
    const hers = 'अरे वाघोबा, मला पण थोडं चॉकलेट दे ना!'
    const copied = 'ಅರೆ ವಾಘೋಬಾ, ಮಲಾ ಪೋಡ್ ಛೊಲಟೆಟ್ ದೇ ನಾ!'
    const real = 'ಅಯ್ಯೋ ಹುಲಿರಾಯ, ನನಗೂ ಸ್ವಲ್ಪ ಚಾಕಲೇಟ್ ಕೊಡು!'
    const toKannada = () => dubhashiCarries(live('test-key'), hers, 'mr-IN', 'kn-IN', 'raja')
    stage({ llm: copied, mayura: real }, { [copied]: 0.01, [real]: 0.13 })
    const across = await toKannada()
    expect(across).toMatchObject({ line: real, guard: { by: 'mayura', passed: true } })
    expect(across.trace.map((t) => t.result)).toContain('mostly her own words in his letters')
    expect(theOthers(across, hers), 'and it is not offered either').toEqual([])
    // Two that did the same do not vouch for each other. Nothing real is left, so she is heard in her own language.
    stage({ llm: copied, mayura: copied }, { [copied]: 0.01 })
    expect(await toKannada()).toMatchObject({ line: hers, guard: { by: 'none', passed: false } })
  })
  it('does not turn her grandmother into somebody else, however sure the guard is', async () => {
    const line = 'दादी सो रही हैं।'
    stage({ llm: 'அம்மா தூங்குறாங்க.', mayura: 'பாட்டி தூங்குறாங்க.' }, { பாட்டி: 0.12 })
    expect((await carries(line)).line).toBe('பாட்டி தூங்குறாங்க.')
    stage({ llm: 'அம்மா தூங்குறாங்க.' })
    const across = await carries(line)
    expect(across).toMatchObject({ line, guard: { by: 'none' } })
    // The parent is told which word it was.
    expect(theOthers(across, line)).toEqual([{ line: 'அம்மா தூங்குறாங்க.', unsure: ['दादी'] }])
  })
  it('puts a line behind the others when it has a word that nobody knows and the two others agree on another', async () => {
    const real = 'ମାଙ୍କଡ଼ ମୋ କଦଳୀ ନେଇଗଲା!'
    const odd = 'ବାନାର୍ତି ମୋ କଦଳୀ ନେଇଗଲା!'
    const go = () => dubhashiCarries(live('test-key'), 'बंदर मेरा केला ले गया!', 'hi-IN', 'od-IN', 'raja')
    const known = (at: number) => stage({ llm: real, mayura: odd, other: 'ମାଙ୍କଡ଼ ମୋର କଦଳୀ ନେଇଗଲା!' }, { [real]: 0.12, [odd]: 0.02 }, undefined, at)
    known(0.18)
    const across = await go()
    expect(across.line).not.toBe(odd)
    expect(across.trace.map((t) => t.result)).toContain('not "ବାନାର୍ତି"')
    known(0.9)
    expect((await go()).line).toBe(odd)
    // Nobody is asked when it is the only one left.
    stage({ mayura: odd })
    expect((await go()).line).toBe(odd)
  })
  it('does not show a reading that is far from her line, where the guard has passed his', async () => {
    const [hers, his, yours] = ['My roti looks like a star.', 'મારી રોટી તારા જેવી દેખાય છે.', 'My roti looks like yours.']
    const far = (at: number) => stage({ llm: yours }, { [hers]: at })
    far(0.8)
    expect(await readBack(live('test-key'), his, 'gu-IN', 'en-IN', hers, true)).toBeUndefined()
    far(0.8)
    expect(await readBack(live('test-key'), his, 'gu-IN', 'en-IN', hers), 'a translation in doubt may well say something else').toBe(yours)
    far(0.2)
    expect(await readBack(live('test-key'), his, 'gu-IN', 'en-IN', hers, true)).toBe(yours)
  })
  it('has a translation by hand for the sample story, and takes it before the others', async () => {
    stage({ llm: 'மாம்பழம் ராஜாவின் தொப்புளில் உள்ளது.' }, { தொப்புளில்: 0.01 })
    expect(await carries('आम तो राजा की टोपी में है।')).toMatchObject({ line: 'மாம்பழம் ராஜாவோட தொப்பியில இருக்கு.', guard: { by: 'us', passed: true } })
  })
  it('shows the parent the least doubtful one, and takes their own words as they are', async () => {
    stage(ALL, { [LLM]: 0.9, [MAYURA]: 0.3, [OTHER]: 0.9 })
    // What is surely wrong is not offered at all.
    expect(theOthers(await carries(), HERS)).toEqual([{ line: MAYURA }])
    // When one went on, the other two are still there for whoever sees that it is wrong.
    stage(ALL)
    const across = await carries()
    expect(theOthers(across, HERS).map((o) => o.line).sort()).toEqual([LLM, MAYURA, OTHER].filter((l) => l !== across.line).sort())
    expect(asTheFamilySays(HERS, OTHER)).toMatchObject({ line: OTHER, guard: { by: 'family', passed: true } })
    expect(asTheFamilySays(HERS, '')).toMatchObject({ line: HERS, guard: { by: 'none', passed: false } })
  })
  it('leaves her an English word she used herself, and any letters for an English reader', () => {
    expect(inHisLetters('என் cow எங்கே?', 'मेरी cow कहाँ है?', 'ta-IN')).toBe(true)
    expect(inHisLetters('என் cow எங்கே?', HERS, 'ta-IN')).toBe(false)
    expect(inHisLetters('Where is my cow?', HERS, 'en-IN')).toBe(true)
    // Found in the last test on new lines: the squirrel began in Hindi letters and ended in Punjabi ones.
    expect(inHisLetters('गिलਹਰੀ ਨੇ ਮੂੰਗਫਲੀ ਕੱਢ ਲਈ।', HERS, 'pa-IN')).toBe(false)
    expect(inHisLetters('ਗਿਲਹਰੀ ਨੇ ਮੂੰਗਫਲੀ ਕੱਢ ਲਈ।', HERS, 'pa-IN')).toBe(true)
    expect(inHisLetters('माझा आंबा कुठे आहे?', HERS, 'mr-IN')).toBe(true)
  })
})

describe('what a translator does wrong in a way that plain code can see', () => {
  const twist = (mayura: string) => fakeSarvam((c) => (c.path === '/translate' && String(c.json!.model).startsWith('mayura') ? { body: { translated_text: mayura } } : c.path === '/translate' || c.path === '/v2/chat/completions' ? { status: 504, body: {} } : undefined))
  it('puts the word right with which Mayura opens a cry', async () => {
    twist('आर बापरे! किती मोठा हत्ती!')
    expect((await dubhashiCarries(live('test-key'), 'ও মা! কত বড় হাতি!', 'bn-IN', 'mr-IN', 'raja')).line).toBe('अरे बापरे! किती मोठा हत्ती!')
    twist('आर या पार!')
    expect((await dubhashiCarries(live('test-key'), 'এবার শেষ!', 'bn-IN', 'hi-IN', 'raja')).line).toBe('आर या पार!')
  })
  it('never offers her own sounds in his letters, which would read back as perfect', () => {
    const tried = [{ line: 'ఆమ్ తో రాజా కీ టోపీ మే హై.', guard: { by: 'sarvam-105b' as const, doubt: 0.3, passed: false } }, { line: 'మామిడి పండు రాజు టోపీలో ఉంది.', guard: { by: 'sarvam-translate' as const, doubt: 0.36, passed: false } }]
    const hers = 'आम तो राजा की टोपी में है।'
    expect(theOthers({ line: hers, guard: { by: 'none', doubt: null, passed: false }, trace: [], tried }, hers)).toEqual([{ line: 'మామిడి పండు రాజు టోపీలో ఉంది.' }])
  })
})
