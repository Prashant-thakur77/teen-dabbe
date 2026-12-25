import type { Face } from './types.ts'
import { written, type Timed } from './words.ts'

/**
 * A stand-in voice for building without a key: a mumble with one hum for each syllable.
 * It is always labelled as a stand-in and never counted.
 */
const RATE = 16_000
const HOW: Record<Face | 'flat', { pitch: number; swing: number; syllable: number; loud: number; breath: number }> = {
  flat: { pitch: 130, swing: 0, syllable: 0.17, loud: 0.3, breath: 0.02 },
  angry: { pitch: 165, swing: 55, syllable: 0.13, loud: 0.75, breath: 0.12 },
  sad: { pitch: 110, swing: -30, syllable: 0.27, loud: 0.22, breath: 0.06 },
  laugh: { pitch: 210, swing: 70, syllable: 0.14, loud: 0.5, breath: 0.08 },
  whisper: { pitch: 0, swing: 0, syllable: 0.16, loud: 0.12, breath: 1 },
}

const syllables = (word: string): number => 1 + (word.match(/[\u0904-\u0914\u093E-\u094C\u0B85-\u0B94\u0BBE-\u0BCC]|[aeiou]+/gi)?.length ?? 0)

/** When each word of the mumble is hummed. The five laughs come after the words. */
function times(text: string, face: Face | 'flat'): Timed[] {
  let at = 0
  return written(text).map((word) => ({ text: word, start: at, end: (at += syllables(word) * HOW[face].syllable) }))
}

/** A WAV file. The words are written into its comment field, so a stand-in ear can read them back. */
export function mumble(text: string, face: Face | 'flat'): Uint8Array<ArrayBuffer> {
  const how = HOW[face]
  const count = Math.max(2, written(text).reduce((sum, w) => sum + syllables(w), 0)) + (face === 'laugh' ? 5 : 0)
  const each = Math.round(how.syllable * RATE)
  const samples = new Float32Array(count * each + RATE / 5)
  let phase = 0
  let seed = text.length * 7919 + 17
  const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff - 1)
  let low = 0
  for (let s = 0; s < count; s++) {
    const isHa = face === 'laugh' && s >= count - 5
    const pitch = how.pitch + how.swing * Math.sin((s / count) * Math.PI * 1.5) + ((s * 37) % 11) - 5
    for (let i = 0; i < each; i++) {
      const at = i / each
      const shape = Math.sin(Math.PI * Math.min(1, at * (isHa ? 2.2 : 1.15))) ** 0.6 || 0
      phase += pitch / RATE
      const hum = Math.sin(2 * Math.PI * phase) + 0.5 * Math.sin(4 * Math.PI * phase) + 0.33 * Math.sin(6 * Math.PI * phase)
      const air = noise()
      low += (air - low) * 0.35
      const v = how.pitch ? hum * 0.5 * (1 - how.breath) + low * how.breath : low
      samples[s * each + i] = v * how.loud * shape
    }
  }
  return wav(samples, JSON.stringify({ text, words: times(text, face) }))
}

function wav(samples: Float32Array, comment: string): Uint8Array<ArrayBuffer> {
  const note = new TextEncoder().encode(comment + '\0')
  const noteSize = note.length + (note.length % 2)
  const list = 4 + 8 + noteSize
  const out = new Uint8Array(44 + 8 + list + samples.length * 2)
  const view = new DataView(out.buffer)
  const tag = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  tag(0, 'RIFF'); view.setUint32(4, out.length - 8, true); tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  tag(36, 'LIST'); view.setUint32(40, list, true); tag(44, 'INFOICMT'); view.setUint32(52, note.length, true)
  out.set(note, 56)
  const data = 56 + noteSize
  tag(data, 'data')
  view.setUint32(data + 4, samples.length * 2, true)
  samples.forEach((v, i) => view.setInt16(data + 8 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return out
}

/** Reads the words and their times back out of a stand-in clip. Null for any other sound. */
export function readMumble(bytes: Uint8Array): { text: string; words: Timed[] } | null {
  const head = String.fromCharCode(...bytes.subarray(44, 52))
  if (head !== 'INFOICMT') return null
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(52, true)
  return JSON.parse(new TextDecoder().decode(bytes.subarray(56, 56 + size - 1))) as { text: string; words: Timed[] }
}
