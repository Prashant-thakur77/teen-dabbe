// Measures a clip: pitch, loudness, and how much of it is voiced. A real whisper has almost no voiced part.
import { spawnSync } from 'node:child_process'

const RATE = 16_000
const FRAME = 640
const HOP = 320

export type Measured = { seconds: number; loudness: number; pitch: number | null; spread: number | null; voiced: number }

export function decode(sound: Uint8Array): Float32Array {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'], { input: sound, maxBuffer: 1 << 28 })
  if (r.status !== 0) throw new Error(`ffmpeg could not read the clip: ${String(r.stderr).slice(0, 200)}`)
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength))
}

export function measure(samples: Float32Array): Measured {
  const frames: { power: number; pitch: number | null }[] = []
  for (let at = 0; at + FRAME * 2 <= samples.length; at += HOP) {
    const f = samples.subarray(at, at + FRAME * 2)
    let power = 0
    for (let i = 0; i < FRAME; i++) power += f[i]! * f[i]!
    frames.push({ power: power / FRAME, pitch: pitchOf(f) })
  }
  const top = Math.max(...frames.map((f) => f.power), 1e-12)
  const active = frames.filter((f) => f.power > top * 0.003)
  const voiced = active.filter((f) => f.pitch !== null).map((f) => f.pitch!).sort((a, b) => a - b)
  const at = (q: number) => voiced[Math.floor(q * (voiced.length - 1))]!
  const mean = active.reduce((s, f) => s + f.power, 0) / Math.max(1, active.length)
  return {
    seconds: samples.length / RATE,
    loudness: 10 * Math.log10(mean + 1e-12),
    pitch: voiced.length > 3 ? at(0.5) : null,
    spread: voiced.length > 3 ? 12 * Math.log2(at(0.9) / at(0.1)) : null,
    voiced: active.length ? voiced.length / active.length : 0,
  }
}

/** Strongest repeat between 70 and 500 Hz, or null when nothing repeats. */
function pitchOf(f: Float32Array): number | null {
  let best = 0
  let lagOfBest = 0
  for (let lag = Math.floor(RATE / 500); lag <= Math.ceil(RATE / 70); lag++) {
    let xy = 0
    let xx = 0
    let yy = 0
    for (let i = 0; i < FRAME; i++) {
      const x = f[i]!
      const y = f[i + lag]!
      xy += x * y
      xx += x * x
      yy += y * y
    }
    const r = xy / Math.sqrt(xx * yy + 1e-12)
    // A longer lag must be clearly better, or an octave below the real pitch would win.
    if (r > best + 0.03) {
      best = r
      lagOfBest = lag
    }
  }
  return best > 0.55 ? RATE / lagOfBest : null
}
