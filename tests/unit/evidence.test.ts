import { describe, expect, it } from 'vitest'
import set from '../../docs/evidence/eleven-set.json' with { type: 'json' }
import { mostMixedUp, readControls, readEleven, readPanel, whatPeopleHeard, type Count, type ElevenRow, type PanelRow } from '../../shared/evidence.ts'
import { langOf } from '../../shared/languages.ts'
import { armFor, FITTING } from '../../shared/lines.ts'
import { LANGS, type Face, type Lang } from '../../shared/types.ts'
import { asCsv, reportRows } from '../../worker/report.ts'

const other = (f: Face): Face => (f === 'sad' ? 'angry' : 'sad')
/** Listeners who hear the performed voice right for the first `good` lines, and always miss the flat one. */
const listener = (seat: number, good: number, more: Partial<PanelRow> = {}): PanelRow[] => {
  let n = 0
  return FITTING.map((l) => {
    const arm = armFor(seat, l)
    const right = arm === 'latest' && n++ < good
    return { at: 1_767_000_000_000, seat, line_id: l.id, voice: l.voice, arm, meant: l.face, heard: right ? l.face : other(l.face), heard_ms: 1500, hindi: 1, first: 1, person: `p${seat}`, ...more }
  })
}
const panel = (good: number, n = 10) => Array.from({ length: n }, (_, seat) => listener(seat, good)).flat()

describe('the listening test', () => {
  it('has six performed and six flat lines for each listener, sixty of each for ten', () => {
    const p = readPanel(panel(6))
    expect(p.listeners).toBe(10)
    expect(p.deciding.latest).toEqual({ right: 60, total: 60 })
    expect(p.deciding.flat).toEqual({ right: 0, total: 60 })
    expect(p.deciding.verdict).toBe('GO')
  })
  it('says no when fewer than six in ten are right, and names the faces under half', () => {
    const p = readPanel(panel(1))
    expect(p.deciding.verdict).toBe('NO-GO')
    expect(p.deciding.dropped.length).toBeGreaterThan(0)
  })
  it('waits for ten finished listeners', () => {
    expect(readPanel(panel(6, 9)).deciding.verdict).toBe('NOT ENOUGH')
  })
  it('leaves out people who stopped early, do not know Hindi or have heard the lines before', () => {
    const rows = [...listener(0, 6), ...listener(1, 6).slice(0, 7), ...listener(2, 6, { hindi: 0 }), ...listener(3, 6, { first: 0 }), ...listener(1000, 6)]
    expect(readPanel(rows).listeners).toBe(1)
  })
  it('counts later listeners, but only the first ten decide', () => {
    const p = readPanel([...panel(6), ...listener(10, 0)])
    expect(p.listeners).toBe(11)
    expect(p.heard.latest.total).toBe(66)
    expect(p.deciding.latest.total).toBe(60)
  })
})

describe('counting', () => {
  const c = (more: Partial<Count>): Count => ({ set: 'fitting', lang: 'hi-IN', voice: 'raja', arm: 'latest', meant: 'angry', heard: 'angry', n: 1, ...more })
  it('never adds the two voices or the two kinds of line together', () => {
    const h = whatPeopleHeard([c({ n: 4 }), c({ arm: 'flat', heard: 'sad', n: 3 }), c({ set: 'neutral', n: 2 }), c({ arm: 'plain-mood', n: 9 })])
    expect(h.latest).toEqual({ right: 4, total: 4 })
    expect(h.flat).toEqual({ right: 0, total: 3 })
    expect(h.neutral).toEqual({ right: 2, total: 2 })
    expect(h.instead.angry.angry).toBe(6)
    const laughs = whatPeopleHeard([c({ n: 4 }), c({ meant: 'laugh', heard: 'laugh', n: 5 }), c({ meant: 'laugh', heard: 'sad', arm: 'flat', n: 2 })])
    expect(laughs.latest).toEqual({ right: 9, total: 9 })
    expect(laughs.noLaugh).toEqual({ latest: { right: 4, total: 4 }, flat: { right: 0, total: 0 } })
  })
  it('names the pair that was mixed up most, by share and not by count', () => {
    const mixed = (counts: Count[]) => mostMixedUp(whatPeopleHeard(counts).instead)
    expect(mixed([c({ n: 40 }), c({ heard: 'sad', n: 4 }), c({ meant: 'whisper', heard: 'whisper', n: 6 }), c({ meant: 'whisper', heard: 'laugh', n: 3 })])).toEqual({ meant: 'whisper', heard: 'laugh', n: 3, of: 9 })
    expect(mixed([c({ n: 9 }), c({ heard: 'sad', n: 1 })])).toBeNull()
    expect(mixed([])).toBeNull()
  })
  it('counts two takes at most, as the page makes them', () => {
    const w = { line: 'a1', lang: 'hi-IN', face: 'whisper', voice: 'raja', arm: 'latest', added: 0, changed: 0 } as const
    const late = [{ ...w, take: 1, kept: false, missing: 1 }, { ...w, take: 2, kept: false, missing: 1 }, { ...w, take: 3, kept: true, missing: 0 }]
    expect(readControls(late, [], [], [], [], []).words).toEqual({ clips: 1, firstTake: 1, kept: 1 })
  })
  it('reads the controls from their rows', () => {
    const w = { line: 'a1', lang: 'hi-IN', face: 'angry', voice: 'raja', arm: 'latest', added: 0, changed: 0 } as const
    const out = readControls(
      [{ ...w, take: 1, kept: false, missing: 0, changed: 1 }, { ...w, take: 2, kept: true, missing: 0 }],
      [{ clip: 'x', kind: 'silence', heard: '', silent: true }],
      [
        { id: 'g1', to: 'ta-IN', half: 'held', good: true, adds: 0.1, loses: 0.1, passed: true },
        { id: 'g2', to: 'ta-IN', half: 'held', good: false, adds: 0.9, loses: 0.1, passed: false },
        { id: 'g3', to: 'ta-IN', half: 'tune', good: false, adds: 0.1, loses: 0.1, passed: true },
      ],
      [{ id: 'p01', fit: true, answer: 0.1, passed: true }, { id: 'u01', fit: false, answer: 0.2, passed: true }],
      [{ id: 'a01', good: true, kind: 'only asks', tells: 0.1, closed: 0.1, unfit: 0, passed: true }, { id: 't01', good: false, kind: 'tells', tells: 0.9, closed: 0.1, unfit: 0, passed: false }],
      [{ id: 'a01', tries: 1, question: 'x?' }, { id: 'a02', tries: 2, question: 'y?' }, { id: 'a03', tries: 0, question: null }],
    )
    expect(out).toEqual({ words: { clips: 1, firstTake: 1, kept: 0 }, silent: { clips: 1, silent: 1 }, guard: { good: { right: 1, total: 1 }, spoiled: { right: 1, total: 1 } }, fit: { play: { right: 1, total: 1 }, stop: { right: 0, total: 1 } }, ask: { good: { right: 1, total: 1 }, spoiled: { right: 1, total: 1 }, own: { stories: 3, first: 1, second: 1 } } })
    expect(readControls([], [], [], [], [], [])).toEqual({ words: null, silent: null, guard: null, fit: null, ask: null })
  })
})

describe('three lines in eleven languages', () => {
  const r = (more: Partial<ElevenRow>): ElevenRow => ({ lang: 'ta-IN', n: 1, face: 'sad', voice: 'raja', said: true, line: 'x', heard: 'x', missing: 0, added: 0, changed: 0, ...more })
  it('counts a clip only when every word came back, and a refused one as a miss', () => {
    const e = readEleven([r({}), r({ face: 'angry', missing: 1 }), r({ face: 'laugh', changed: 1 }), r({ face: 'whisper', said: false }), r({ face: null }), r({ face: null, lang: 'hi-IN', added: 1 })])!
    expect(e.latest).toEqual({ right: 1, total: 4 })
    expect(e.flat).toEqual({ right: 1, total: 2 })
    expect(e.byFace.find((f) => f.face === 'sad')!.whole).toEqual({ right: 1, total: 1 })
    expect(e.byLang.find((l) => l.lang === 'hi-IN')).toMatchObject({ latest: { right: 0, total: 0 }, flat: { right: 0, total: 1 } })
    expect(e.byLang.find((l) => l.lang === 'ta-IN')!.byFace.whisper).toEqual({ right: 0, total: 1 })
    expect(readEleven([])).toBeNull()
  })
  it('has three lines for each language, in its own letters', () => {
    expect(set.map((s) => s.lang).sort()).toEqual([...LANGS].sort())
    for (const { lang, lines } of set) {
      expect(lines, lang).toHaveLength(3)
      for (const line of lines) expect(langOf(line, lang as Lang), line).toBe(lang)
    }
  })
})

describe('the report', () => {
  const at = Date.parse('2026-12-26T10:00:00Z')
  const rows = reportRows(
    [{ at, source: 'visitor', lineId: 's1', lang: 'hi-IN', voice: 'raja', arm: 'latest', meant: 'sad', heard: 'whisper' }, { at, source: 'family', lineId: null, lang: 'ta-IN', voice: 'dost', arm: 'latest', meant: 'sad', heard: 'angry' }],
    [{ at, kind: 'word', face: 'laugh', lang: 'ta-IN', voice: 'billi', arm: 'plain-mood', take: 2, missing: 1, added: 0, changed: 2 }],
    { test: 'a', ran: null, rows: [] },
    { ran: null, rows: [] },
  )
  it('gives one row for each miss, with a line only for our own samples', () => {
    expect(rows).toHaveLength(3)
    expect(rows[0]).toMatchObject({ when: '2026-12-26', line: 'मेरा आम खो गया।', face_meant: 'sad', face_heard: 'whisper' })
    expect(rows[1]!.line).toBeNull()
    expect(rows[2]).toMatchObject({ kind: 'word', source: 'maker', words_missing: 1, words_changed: 2, line: null })
  })
  it('opens in a spreadsheet with Hindi letters and safe commas', () => {
    const csv = asCsv(rows)
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv.split('\r\n')[0]).toContain('when,kind,source,lang')
    expect(csv).toContain('मेरा आम खो गया।')
    expect(csv).toContain('"bulbul:v4-flash with speed, pitch and loudness"')
  })
})
