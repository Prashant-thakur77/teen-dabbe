/** Below this nothing on the recording is a voice: a whisper close to a phone is several times louder. */
const NOTHING = 0.002
const PART = 800

/** Is this WAV recording as good as empty? Asked before the ear is, which can hear "yes" in pure silence. Other formats are never judged. */
export function isEmpty(bytes: Uint8Array): boolean {
  const text = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  if (bytes.length < 46 || text(0) !== 'RIFF' || text(8) !== 'WAVE') return false
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let at = 12
  let sixteen = false
  while (at + 8 <= bytes.length && text(at) !== 'data') {
    if (text(at) === 'fmt ' && at + 24 <= bytes.length) sixteen = view.getUint16(at + 8, true) === 1 && view.getUint16(at + 22, true) === 16
    at += 8 + view.getUint32(at + 4, true) + (view.getUint32(at + 4, true) % 2)
  }
  if (!sixteen || at + 8 > bytes.length) return false
  const end = Math.min(bytes.length, at + 8 + view.getUint32(at + 4, true)) - 1
  let sum = 0
  let n = 0
  for (let i = at + 8; i < end; i += 2) {
    const v = view.getInt16(i, true) / 32768
    sum += v * v
    if (++n === PART) {
      if (Math.sqrt(sum / n) >= NOTHING) return false
      sum = n = 0
    }
  }
  return n === 0 || Math.sqrt(sum / n) < NOTHING
}
