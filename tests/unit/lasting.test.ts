import { describe, expect, it } from 'vitest'
import { PARTS, readLasting, type Ask, type LastingRow } from '../../shared/lasting.ts'
import type { ActedRow } from '../../shared/acted.ts'
import { FACES, type Face, type Lang } from '../../shared/types.ts'

const DOES: Record<Face, Partial<ActedRow>> = { angry: { pitch: 400 }, sad: { loudness: -20 }, laugh: { pitch: 260, spread: 6 }, whisper: { pitch: null, spread: null, voiced: 0.1, loudness: -24 } }
const clip = (lang: Lang, n: number, face: Face | null, acts = true): ActedRow => ({ lang, n, face, seconds: 2, loudness: -14, pitch: 200, spread: 3, voiced: 0.7, ...(face && acts ? DOES[face] : {}) })
const short = (['hi-IN', 'ta-IN'] as Lang[]).flatMap((lang) => [1, 2, 3].flatMap((n) => [...FACES, null].map((face) => clip(lang, n, face))))
/** A voice that stops acting after the first part when it is asked only once. */
const long: LastingRow[] = [1, 2].flatMap((n) => PARTS.flatMap((part) => [
  { ...clip('en-IN', n, null), ask: null, part, lost: 0 },
  ...FACES.flatMap((face) => (['once', 'each'] as Ask[]).map((ask) => ({ ...clip('en-IN', n, face, ask === 'each' || part === 1), ask, part, lost: ask === 'each' && n === 1 ? 1 : 0 }))),
]))

describe('how long a feeling lasts', () => {
  it('sees a feeling that fades, and one that is kept up', () => {
    const [once, each] = readLasting(long, short)!
    expect(each!.named).toEqual(PARTS.map(() => ({ right: 8, total: 8 })))
    expect(once!.named[0]).toEqual({ right: 8, total: 8 })
    // Without a feeling every clip sounds the same, so the rule gives one answer for all four.
    expect(once!.named[2]).toEqual({ right: 2, total: 8 })
    expect(once!.byFace).toHaveLength(FACES.length)
  })
  it('counts the words of a clip once and not three times', () => {
    const [once, each] = readLasting(long, short)!
    expect(once!.whole).toEqual({ right: 8, total: 8 })
    expect(each!.whole).toEqual({ right: 4, total: 8 })
  })
  it('says nothing before it is measured', () => expect(readLasting([], short)).toBeNull())
})
