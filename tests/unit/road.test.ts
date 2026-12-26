import { expect, test } from 'vitest'
import { heightAt, roadOf } from '../../shared/road.ts'

const RATE = 16_000
/** Quiet, then a tone of this loudness and length, then quiet. */
const say = (loud: number, seconds: number, quiet = 0.3) =>
  Float32Array.from({ length: Math.round(RATE * (seconds + 2 * quiet)) }, (_, i) => {
    const t = i / RATE - quiet
    return t >= 0 && t < seconds ? Math.sin(t * 2 * Math.PI * 200) * loud : 0
  })
const top = (r: { hills: number[] }) => Math.max(...r.hills)

test('a louder voice makes a higher road, on one scale for all clips', () => {
  const [shout, talk, whisper] = [0.6, 0.12, 0.02].map((l) => roadOf(say(l, 1), RATE)!)
  expect(top(shout!)).toBeGreaterThan(top(talk!) + 0.1)
  expect(top(talk!)).toBeGreaterThan(top(whisper!) + 0.1)
  expect(top(shout!)).toBeLessThanOrEqual(1)
})

test('the road is as long as the voice, without the silence around it', () => {
  const road = roadOf(say(0.4, 0.8), RATE)!
  expect(road.seconds).toBeCloseTo(0.8, 1)
  expect(roadOf(say(0.4, 1.9), RATE)!.seconds).toBeCloseTo(1.9, 1)
  // It starts at the first sound, wherever that is in the clip.
  expect(road.from).toBeGreaterThan(0.15)
  expect(road.to).toBeLessThan(1.25)
})

test('a pause between two words is a valley', () => {
  const [a, b] = [say(0.4, 0.4, 0), say(0.4, 0.4, 0)]
  const both = new Float32Array(a.length + RATE * 0.3 + b.length)
  both.set(a)
  both.set(b, both.length - b.length)
  const road = roadOf(both, RATE)!
  expect(heightAt(road, 0.55)).toBeLessThan(0.05)
  expect(road.seconds).toBeCloseTo(1.1, 1)
  expect(heightAt(road, 0.2)).toBeGreaterThan(0.6)
  expect(heightAt(road, 0.9)).toBeGreaterThan(0.6)
})

test('it climbs from the ground and comes back to it', () => {
  const { hills } = roadOf(say(0.4, 0.8), RATE)!
  expect(hills[0]).toBeLessThan(top({ hills }) / 3)
  expect(hills.at(-1)).toBeLessThan(top({ hills }) / 3)
})

test('the ground is flat before and after, and there is no road in silence', () => {
  const road = roadOf(say(0.4, 0.5), RATE)!
  expect(heightAt(road, 0)).toBe(0)
  expect(heightAt(road, 5)).toBe(0)
  expect(roadOf(new Float32Array(RATE), RATE)).toBeNull()
  expect(roadOf(new Float32Array(0), RATE)).toBeNull()
})
