import { describe, expect, it } from 'vitest'
import { measure } from '../../scripts/measure.ts'

const tone = (hz: number, loud = 0.5) => Float32Array.from({ length: 16_000 }, (_, i) => loud * (Math.sin((2 * Math.PI * hz * i) / 16_000) + 0.4 * Math.sin((4 * Math.PI * hz * i) / 16_000)))
let seed = 5
const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff - 1)

describe('measuring a voice', () => {
  it.each([110, 180, 240, 330])('finds a pitch of %i Hz', (hz) => {
    const m = measure(tone(hz))
    expect(Math.abs(m.pitch! - hz) / hz).toBeLessThan(0.04)
    expect(m.voiced).toBeGreaterThan(0.95)
  })
  it('finds no pitch in breath, which is what a whisper is', () => {
    const m = measure(Float32Array.from({ length: 16_000 }, () => 0.2 * noise()))
    expect(m.voiced).toBeLessThan(0.1)
  })
  it('reads half the size as six decibels less', () => {
    expect(measure(tone(200, 0.5)).loudness - measure(tone(200, 0.25)).loudness).toBeCloseTo(6, 0)
  })
})
