import type { Drawing, Point, Stroke, VoiceId } from './types.ts'

const NEAR = 45
const STEP = 15

/** Points along a stroke, close enough together that a gap cannot be missed. */
function dots(s: Stroke): Point[] {
  const out: Point[] = []
  for (let i = 0; i + 1 < s.p.length; i += 2) {
    const x = s.p[i]!
    const y = s.p[i + 1]!
    const last = out.at(-1)
    if (last) {
      const steps = Math.floor(Math.hypot(x - last.x, y - last.y) / STEP)
      const from = { ...last }
      for (let k = 1; k <= steps; k++) out.push({ x: from.x + ((x - from.x) * k) / (steps + 1), y: from.y + ((y - from.y) * k) / (steps + 1) })
    }
    out.push({ x, y })
  }
  return out
}

/** Groups strokes that touch or nearly touch. Returns a group number for each stroke. */
export function groupStrokes(strokes: Stroke[]): number[] {
  const parent = strokes.map((_, i) => i)
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i]!)))
  const cells = new Map<string, { x: number; y: number; stroke: number }[]>()
  strokes.forEach((s, stroke) => {
    for (const { x, y } of dots(s)) {
      const cx = Math.floor(x / NEAR)
      const cy = Math.floor(y / NEAR)
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (const q of cells.get(`${cx + dx},${cy + dy}`) ?? []) {
            if (root(q.stroke) !== root(stroke) && Math.hypot(q.x - x, q.y - y) < NEAR) parent[root(q.stroke)] = root(stroke)
          }
        }
      }
      const key = `${cx},${cy}`
      const list = cells.get(key)
      if (list) list.push({ x, y, stroke })
      else cells.set(key, [{ x, y, stroke }])
    }
  })
  return strokes.map((_, i) => root(i))
}

/** Eyes, a mouth or buttons do not touch the outline round them. They still belong to it. */
const SMALL = 220
const SHARE = 0.15
/** A wide mouth in a big round face is long, but flat. */
const smile = (b: { w: number; h: number }) => b.w <= SMALL * 2 && b.h <= 160 && b.h < b.w * 0.5

function joinFeatures(strokes: Stroke[], groups: number[]): number[] {
  const parts = [...new Set(groups)].map((id) => {
    const box = boundsOf(strokes.filter((_, i) => groups[i] === id))
    return { id, ...box, area: box.w * box.h }
  })
  const home = new Map<number, number>()
  for (const a of parts) {
    if (Math.max(a.w, a.h) > SMALL && !smile(a)) continue
    const around = parts
      .filter((b) => b.id !== a.id && a.area < b.area * SHARE && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h)
      .sort((b, c) => b.area - c.area)[0]
    if (around) home.set(a.id, around.id)
  }
  const settle = (id: number): number => (home.has(id) ? settle(home.get(id)!) : id)
  return groups.map(settle)
}

const length = (s: Stroke): number => {
  let sum = s.w
  for (let i = 2; i + 1 < s.p.length; i += 2) sum += Math.hypot(s.p[i]! - s.p[i - 2]!, s.p[i + 1]! - s.p[i - 1]!)
  return sum
}

/** A hat that hovers over the head is this close at most. */
const BESIDE = 40

/** The strokes that make up the figure she touched. Empty when she touched bare paper. */
export function figureAt(strokes: Stroke[], touch: Point, reach = 200): number[] {
  const groups = joinFeatures(strokes, groupStrokes(strokes))
  let best = -1
  let nearest = reach
  strokes.forEach((s, i) => {
    for (const d of dots(s)) {
      const far = Math.hypot(d.x - touch.x, d.y - touch.y)
      if (far < nearest) {
        nearest = far
        best = i
      }
    }
  })
  if (best < 0) return []
  const chosen = strokes.map((_, i) => i).filter((i) => groups[i] === groups[best])
  const ink = (list: number[]) => list.reduce((sum, i) => sum + length(strokes[i]!), 0)
  const all = strokes.map((_, i) => i)
  if (ink(chosen) <= ink(all) * 0.85) return chosen
  // When nearly everything is one figure, the few loose strokes on it or right beside it belong to it too. The sun in the corner does not.
  const { x, y, w, h } = boundsOf(chosen.map((i) => strokes[i]!))
  const beside = (i: number) => {
    const s = boundsOf([strokes[i]!])
    return s.x < x + w + BESIDE && s.x + s.w > x - BESIDE && s.y < y + h + BESIDE && s.y + s.h > y - BESIDE
  }
  return all.filter((i) => groups[i] === groups[best] || beside(i))
}

/** One who has been in the story: only the figure, without what was drawn around it. */
export type Actor = { drawing: Drawing; mouth?: Point; voice?: VoiceId }

/** Everybody who has talked so far, each of them once. They can come back in a later box. */
export function actorsIn(boxes: Actor[]): Actor[] {
  const seen = new Set<string>()
  return boxes.flatMap(({ drawing, mouth, voice }) => {
    if (!mouth) return []
    const mine = new Set(drawing.image ? [] : figureAt(drawing.strokes, mouth, 1500))
    const alone: Drawing = drawing.image ? drawing : { strokes: drawing.strokes.filter((_, i) => mine.has(i)) }
    const mark = JSON.stringify(alone)
    if (seen.has(mark) || (!alone.image && !alone.strokes.length)) return []
    seen.add(mark)
    return [{ drawing: alone, mouth, ...(voice ? { voice } : {}) }]
  })
}

/** The king with a mango under his crown is still the king. Whoever shares most of their lines with somebody before them is left out. */
export function oneOfEach(actors: Actor[]): Actor[] {
  const kept: Set<string>[] = []
  return actors.filter(({ drawing }) => {
    const lines = new Set(drawing.strokes.map((s) => JSON.stringify(s)))
    if (!drawing.image && kept.some((k) => [...lines].filter((l) => k.has(l)).length > Math.min(k.size, lines.size) * 0.7)) return false
    kept.push(lines)
    return true
  })
}

export function boundsOf(strokes: Stroke[]): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const s of strokes) {
    for (let i = 0; i + 1 < s.p.length; i += 2) {
      x0 = Math.min(x0, s.p[i]! - s.w / 2)
      x1 = Math.max(x1, s.p[i]! + s.w / 2)
      y0 = Math.min(y0, s.p[i + 1]! - s.w / 2)
      y1 = Math.max(y1, s.p[i + 1]! + s.w / 2)
    }
  }
  return x0 === Infinity ? { x: 0, y: 0, w: 1000, h: 1000 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}
