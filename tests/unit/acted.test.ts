import { describe, expect, it } from 'vitest'
import { ACTED, readActed, type ActedRow } from '../../shared/acted.ts'
import { FACES, LANGS, type Face } from '../../shared/types.ts'

/** What each feeling does to a plain reading in this made-up voice. */
const DOES: Record<Face, Partial<ActedRow>> = {
  angry: { pitch: 400, loudness: -10 }, sad: { pitch: 180, seconds: 3 }, laugh: { pitch: 260, seconds: 4 }, whisper: { pitch: null, spread: null, voiced: 0.1, loudness: -24 },
}
const voice = (does: (face: Face) => Partial<ActedRow>): ActedRow[] => LANGS.flatMap((lang) => [1, 2].flatMap((n) =>
  ([...FACES, null] as (Face | null)[]).map((face) => ({ lang, n, face, seconds: 2 + n / 10, loudness: -14, pitch: 200 + n, spread: 3, voiced: 0.7, ...(face ? does(face) : {}) }))))

describe('the feeling by the sound alone', () => {
  it('names every clip of a voice that acts the same way in every language', () => {
    const a = readActed(voice((f) => DOES[f]))!
    expect(a.all).toEqual({ right: LANGS.length * 8, total: LANGS.length * 8 })
    expect(a.noLaugh).toEqual({ right: LANGS.length * 6, total: LANGS.length * 6 })
    expect(a.byFace.find((f) => f.face === 'angry')!.change[0]).toBeGreaterThan(10)
  })
  it('gets no more than luck from a voice that never acts', () => {
    expect(readActed(voice(() => ({})))!.all.right).toBe(LANGS.length * 2)
  })
  it('learns nothing from the language it is asked about', () => {
    const rows = voice((f) => DOES[f])
    // In Tamil anger and sorrow are swapped, and only there. The rule must fall for it.
    const odd = rows.map((r) => (r.lang !== 'ta-IN' || (r.face !== 'angry' && r.face !== 'sad') ? r : { ...r, face: r.face === 'angry' ? 'sad' as const : 'angry' as const }))
    const a = readActed(odd)!
    expect(a.byLang.find((l) => l.lang === 'ta-IN')!.named).toEqual({ right: 4, total: 8 })
    expect(a.instead.angry.sad).toBe(2)
  })
  it('counts every measured clip once', () => {
    const a = readActed()!
    expect(ACTED.rows).toHaveLength(165)
    expect(a.all.total).toBe(132)
    expect(a.byFace.reduce((s, f) => s + f.named.right, 0)).toBe(a.all.right)
    expect(a.byLang.reduce((s, l) => s + l.named.right, 0)).toBe(a.all.right)
  })
  it('says nothing before it is measured', () => {
    expect(readActed([])).toBeNull()
  })
})
