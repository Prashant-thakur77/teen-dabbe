import type { Face, Stroke } from '../../shared/types.ts'

/** A figure a child drew herself has no poses of its own. So it leans, and there is a sign over its head that can be told from across a room. */
export const LEAN: Record<Face, { turn: number; wide: number; tall: number }> = {
  angry: { turn: 0.13, wide: 1.08, tall: 0.97 },
  sad: { turn: -0.09, wide: 1.06, tall: 0.86 },
  laugh: { turn: -0.17, wide: 0.97, tall: 1.05 },
  whisper: { turn: 0.21, wide: 0.93, tall: 0.93 },
}

const [INK, RED, ORANGE, , BLUE, PINK] = [0, 1, 2, 3, 4, 5]
const line = (c: number, w: number, ...p: number[]): Stroke => ({ c, w, p })
const ring = (c: number, w: number, x: number, y: number, r: number, from = 0, to = Math.PI * 2, turns = 1): Stroke => {
  const n = 40 * turns
  return line(c, w, ...Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * turns * i) / n
    const far = turns > 1 ? r * (0.25 + (0.75 * i) / n) : r
    return [x + far * Math.cos(a), y + far * Math.sin(a) * (turns > 1 ? 0.62 : 1)]
  }).flat())
}
const star = (x: number, y: number, r: number): Stroke => line(ORANGE, 34, ...Array.from({ length: 11 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5
  return [x + (i % 2 ? r * 0.46 : r) * Math.cos(a), y + (i % 2 ? r * 0.46 : r) * Math.sin(a)]
}).flat())
const drop = (x: number, y: number): Stroke => line(BLUE, 46, x, y, x - 34, y + 110)

/** On a sheet of 1000 by 1000: a storm, a rain cloud, stars, or the moon. */
export const SIGN: Record<Face, Stroke[]> = {
  angry: [ring(INK, 40, 480, 400, 330, 0, Math.PI * 2, 4), line(RED, 58, 600, 560, 470, 720, 610, 720, 480, 930)],
  sad: [
    line(INK, 40, 230, 560, 130, 520, 110, 420, 170, 330, 270, 320, 310, 210, 430, 140, 560, 170, 630, 270, 760, 250, 860, 330, 870, 450, 800, 540, 690, 560, 230, 560),
    drop(330, 680), drop(520, 760), drop(710, 680),
  ],
  laugh: [star(190, 620, 170), star(500, 330, 210), star(820, 620, 170)],
  whisper: [
    line(PINK, 42, 560, 160, 420, 210, 330, 330, 320, 480, 380, 620, 500, 710, 650, 720, 760, 660, 640, 640, 550, 560, 510, 440, 520, 300, 560, 160),
    line(ORANGE, 52, 800, 300), line(ORANGE, 40, 180, 250), line(ORANGE, 46, 860, 520),
  ],
}
