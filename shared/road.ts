/** A clip as a road: how loud it is at every moment, on one scale for all clips, so that two roads can be laid side by side. */
export type Road = {
  /** How long the voice is heard. */
  seconds: number
  /** Where the road begins and ends inside the clip: a step before the first sound, a step after the last. */
  from: number
  to: number
  /** Heights from 0 to 1, evenly spaced from `from` to `to`. */
  hills: number[]
}

const STEP = 0.025
/** Decibels under full scale. Below the first is a quiet room, at the second somebody shouts. */
const [QUIET, SHOUT] = [-50, -10]
const VOICE = 0.12
/** Rolling ground, not needles: each point is the middle of so many neighbours on both sides. */
const SMOOTH = 3

/** Null when nothing is heard in it. */
export function roadOf(samples: Float32Array, rate: number): Road | null {
  const size = Math.max(1, Math.round(rate * STEP))
  const raw = Array.from({ length: Math.ceil(samples.length / size) }, (_, i) => {
    const part = samples.subarray(i * size, (i + 1) * size)
    let sum = 0
    for (const v of part) sum += v * v
    const loud = 10 * Math.log10(sum / part.length + 1e-12)
    return Math.max(0, Math.min(1, (loud - QUIET) / (SHOUT - QUIET)))
  })
  const first = raw.findIndex((h) => h > VOICE)
  if (first < 0) return null
  const last = raw.findLastIndex((h) => h > VOICE)
  const begin = first - SMOOTH
  const hills = Array.from({ length: last - first + 1 + 2 * SMOOTH }, (_, i) => {
    let sum = 0
    for (let j = -SMOOTH; j <= SMOOTH; j++) sum += raw[begin + i + j] ?? 0
    return sum / (2 * SMOOTH + 1)
  })
  return { seconds: (last + 1 - first) * STEP, from: begin * STEP, to: (last + 1 + SMOOTH) * STEP, hills }
}

export const lengthOf = (r: Road): number => r.to - r.from

/** How high the road is at a moment of the clip. Flat ground before and after. */
export function heightAt(road: Road, seconds: number): number {
  if (seconds < road.from || seconds > road.to) return 0
  const at = ((seconds - road.from) / lengthOf(road)) * (road.hills.length - 1)
  const low = road.hills[Math.floor(at)]!
  const high = road.hills[Math.ceil(at)]!
  return low + (high - low) * (at % 1)
}
