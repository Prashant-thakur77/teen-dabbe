import { describe, expect, it } from 'vitest'
import { isEmpty } from '../../worker/quiet.ts'

function wav(level: (second: number) => number, seconds = 2): Uint8Array {
  const n = seconds * 16_000
  const b = new DataView(new ArrayBuffer(44 + n * 2))
  const put = (at: number, s: string) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)))
  put(0, 'RIFF'); put(8, 'WAVEfmt '); put(36, 'data')
  b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint16(34, 16, true); b.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.round(level(i / 16_000) * 32767 * Math.sin(i / 9)), true)
  return new Uint8Array(b.buffer)
}

describe('an empty recording', () => {
  it('is silence, or air that is hardly there', () => {
    expect(isEmpty(wav(() => 0))).toBe(true)
    expect(isEmpty(wav(() => 0.001))).toBe(true)
  })
  it('is not a soft voice, nor one short word in a long silence', () => {
    expect(isEmpty(wav(() => 0.008))).toBe(false)
    expect(isEmpty(wav((s) => (s > 1 && s < 1.2 ? 0.02 : 0)))).toBe(false)
  })
  it('is never said of a sound that cannot be measured here', () => {
    expect(isEmpty(new Uint8Array([1, 2, 3]))).toBe(false)
    expect(isEmpty(new Uint8Array(500))).toBe(false)
  })
})
