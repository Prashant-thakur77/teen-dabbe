import { RING, ROWS, SHEET } from '../../shared/sheet.ts'
import { FACES, type Face, type Point } from '../../shared/types.ts'

/** Plain picture maths. Nothing here talks to a server, and nothing needs a browser. */
export type Picture = { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer> }
/** The straightened page has this many dots for each dot of the sheet, so crayon stays sharp. */
const Z = 1.5
const WIDE = SHEET.w * Z
const TALL = SHEET.h * Z
const dots = (v: number) => Math.round(v * Z)

/** `written` is a picture of the line, null when nobody wrote one. */
export type Cut = { drawing: Picture | null; face: Face | null; written: Picture | null }

/** Why no sheet was found, so the page can say what to do about it. */
export type NoSheet = 'three-corners' | 'no-corners' | 'other-paper'

/** Finds the sheet in a photo, straightens it and cuts it up. */
export function scan(photo: Picture): Cut[] | NoSheet {
  const map = findSheet(photo, darkSpots(photo))
  if (typeof map === 'string') return map
  const page = evenLight(straighten(photo, map))
  return ROWS.map((row) => ({
    drawing: cutOut(page, dots(row.draw.x + 9), dots(row.draw.y + 9), dots(row.draw.size - 18)),
    face: circled(page, row.faces),
    written: lineOf(page, row.say),
  }))
}

// ---------- finding the sheet ----------

/** 1 where a dot is clearly darker than its surroundings, so a shadow does not count as ink. */
function darkSpots({ w, h, data }: Picture): Uint8Array {
  const grey = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) grey[i] = 0.3 * data[i * 4]! + 0.59 * data[i * 4 + 1]! + 0.11 * data[i * 4 + 2]!
  const sums = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) {
    let row = 0
    for (let x = 0; x < w; x++) {
      row += grey[y * w + x]!
      sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1]! + row
    }
  }
  const reach = Math.round(Math.max(w, h) / 14)
  const out = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - reach)
    const y1 = Math.min(h, y + reach)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - reach)
      const x1 = Math.min(w, x + reach)
      const sum = sums[y1 * (w + 1) + x1]! - sums[y0 * (w + 1) + x1]! - sums[y1 * (w + 1) + x0]! + sums[y0 * (w + 1) + x0]!
      if (grey[y * w + x]! < (sum / ((x1 - x0) * (y1 - y0))) * 0.7) out[y * w + x] = 1
    }
  }
  return out
}

type Blob = { x: number; y: number; area: number }

/** Filled, compact dark shapes. The test stays the same however the page is turned. */
function squares(dark: Uint8Array, w: number, h: number): Blob[] {
  const seen = new Uint8Array(w * h)
  const stack = new Int32Array(w * h)
  const out: Blob[] = []
  for (let start = 0; start < w * h; start++) {
    if (!dark[start] || seen[start]) continue
    let top = 0
    stack[top++] = start
    seen[start] = 1
    let area = 0
    let sx = 0
    let sy = 0
    let sxx = 0
    let syy = 0
    while (top > 0) {
      const at = stack[--top]!
      const x = at % w
      const y = (at - x) / w
      area++
      sx += x
      sy += y
      sxx += x * x
      syy += y * y
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        const next = ny * w + nx
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && dark[next] && !seen[next]) {
          seen[next] = 1
          stack[top++] = next
        }
      }
    }
    if (area < w * h * 0.00012 || area > w * h * 0.012) continue
    const cx = sx / area
    const cy = sy / area
    // A filled square gives one sixth. Lines, rings and scribbles give much more.
    const spread = (sxx / area - cx * cx + syy / area - cy * cy) / area
    if (spread < 0.2) out.push({ x: cx, y: cy, area })
  }
  return out.sort((a, b) => b.area - a.area).slice(0, 16)
}

type Map8 = readonly number[]

function findSheet({ w, h }: Picture, dark: Uint8Array): Map8 | NoSheet {
  const found = squares(dark, w, h)
  const sets: { corners: Blob[]; size: number }[] = []
  for (let a = 0; a < found.length; a++)
    for (let b = a + 1; b < found.length; b++)
      for (let c = b + 1; c < found.length; c++)
        for (let d = c + 1; d < found.length; d++) {
          const four = [found[a]!, found[b]!, found[c]!, found[d]!]
          if (four[0]!.area > four[3]!.area * 4) continue
          const corners = clockwise(four)
          const size = sizeOf(corners)
          if (size > w * h * 0.08) sets.push({ corners, size })
        }
  sets.sort((x, y) => y.size - x.size)
  for (const { corners } of sets) {
    for (let turn = 0; turn < 4; turn++) {
      const map = mapping(SHEET.corners, corners.map((_, i) => corners[(i + turn) % 4]!))
      if (map && isOurs(map, dark, w, h)) return map
    }
  }
  if (sets.length) return 'other-paper'
  return found.filter((b) => b.area > w * h * 0.0004).length === 3 ? 'three-corners' : 'no-corners'
}

function clockwise(four: Blob[]): Blob[] {
  const x = four.reduce((s, p) => s + p.x, 0) / 4
  const y = four.reduce((s, p) => s + p.y, 0) / 4
  return [...four].sort((a, b) => Math.atan2(a.y - y, a.x - x) - Math.atan2(b.y - y, b.x - x))
}
const sizeOf = (p: Point[]) => Math.abs(p.reduce((s, a, i) => s + a.x * p[(i + 1) % 4]!.y - p[(i + 1) % 4]!.x * a.y, 0)) / 2

/** The eight numbers that carry a point of the sheet to its place in the photo. */
function mapping(from: readonly Point[], to: readonly Point[]): Map8 | null {
  const rows = from.flatMap(({ x, y }, i) => {
    const { x: u, y: v } = to[i]!
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]
  })
  for (let c = 0; c < 8; c++) {
    let best = c
    for (let r = c + 1; r < 8; r++) if (Math.abs(rows[r]![c]!) > Math.abs(rows[best]![c]!)) best = r
    ;[rows[c], rows[best]] = [rows[best]!, rows[c]!]
    const lead = rows[c]![c]!
    if (Math.abs(lead) < 1e-9) return null
    for (let r = 0; r < 8; r++) {
      if (r === c) continue
      const k = rows[r]![c]! / lead
      for (let j = c; j < 9; j++) rows[r]![j]! -= k * rows[c]![j]!
    }
  }
  return rows.map((r, i) => r[8]! / r[i]!)
}
const place = (m: Map8, x: number, y: number): [number, number] => {
  const d = m[6]! * x + m[7]! * y + 1
  return [(m[0]! * x + m[1]! * y + m[2]!) / d, (m[3]! * x + m[4]! * y + m[5]!) / d]
}

/** The small square must be where it belongs, and so must the frames of the three boxes. */
function isOurs(m: Map8, dark: Uint8Array, w: number, h: number): boolean {
  const at = (x: number, y: number) => {
    const [px, py] = place(m, x, y)
    const ix = Math.round(px)
    const iy = Math.round(py)
    return ix >= 0 && iy >= 0 && ix < w && iy < h && dark[iy * w + ix] === 1
  }
  const near = (x: number, y: number) => {
    for (let d = -9; d <= 9; d += 1.5) if (at(x + d, y) || at(x, y + d)) return true
    return false
  }
  const { up } = SHEET
  if (![[0, 0], [-6, -6], [6, 6], [-6, 6], [6, -6]].every(([dx, dy]) => at(up.x + dx!, up.y + dy!))) return false
  let hit = 0
  let all = 0
  for (const { draw: { x, y, size } } of ROWS) {
    for (let s = 20; s < size; s += 30) {
      for (const [px, py] of [[x + s, y], [x + s, y + size], [x, y + s], [x + size, y + s]] as const) {
        all++
        if (near(px, py)) hit++
      }
    }
  }
  return hit / all > 0.7
}

// ---------- making it flat and even ----------

function straighten({ w, h, data }: Picture, m: Map8): Picture {
  const out = new Uint8ClampedArray(WIDE * TALL * 4)
  for (let y = 0; y < TALL; y++) {
    for (let x = 0; x < WIDE; x++) {
      const [px, py] = place(m, x / Z, y / Z)
      const x0 = Math.max(0, Math.min(w - 2, Math.floor(px)))
      const y0 = Math.max(0, Math.min(h - 2, Math.floor(py)))
      const fx = Math.max(0, Math.min(1, px - x0))
      const fy = Math.max(0, Math.min(1, py - y0))
      const a = (y0 * w + x0) * 4
      const o = (y * WIDE + x) * 4
      for (let c = 0; c < 3; c++) {
        const above = data[a + c]! * (1 - fx) + data[a + 4 + c]! * fx
        const below = data[a + w * 4 + c]! * (1 - fx) + data[a + w * 4 + 4 + c]! * fx
        out[o + c] = above * (1 - fy) + below * fy
      }
      out[o + 3] = 255
    }
  }
  return { w: WIDE, h: TALL, data: out }
}

const TILE = 62 * Z
/** Divides by the colour of the bare paper nearby, so shade and yellow lamp light disappear and paper is white. */
function evenLight(page: Picture): Picture {
  const { w, h, data } = page
  const cols = Math.ceil(w / TILE)
  const rows = Math.ceil(h / TILE)
  const paper = new Float32Array(cols * rows * 3)
  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      for (let c = 0; c < 3; c++) {
        const seen: number[] = []
        for (let y = ty * TILE; y < Math.min(h, (ty + 1) * TILE); y += 5) for (let x = tx * TILE; x < Math.min(w, (tx + 1) * TILE); x += 5) seen.push(data[(y * w + x) * 4 + c]!)
        seen.sort((a, b) => a - b)
        paper[(ty * cols + tx) * 3 + c] = seen[Math.floor(seen.length * 0.85)]!
      }
    }
  }
  // A tile full of crayon has no bare paper, so it borrows from the brightest one around it.
  const best = paper.slice()
  for (let ty = 0; ty < rows; ty++)
    for (let tx = 0; tx < cols; tx++)
      for (let c = 0; c < 3; c++)
        for (let y = Math.max(0, ty - 2); y <= Math.min(rows - 1, ty + 2); y++)
          for (let x = Math.max(0, tx - 2); x <= Math.min(cols - 1, tx + 2); x++) {
            const v = paper[(y * cols + x) * 3 + c]!
            const i = (ty * cols + tx) * 3 + c
            if (v * 0.72 > paper[i]!) best[i] = Math.max(best[i]!, v * 0.95)
          }
  const out = new Uint8ClampedArray(data.length)
  for (let y = 0; y < h; y++) {
    const gy = Math.max(0, Math.min(rows - 1.001, y / TILE - 0.5))
    const y0 = Math.floor(gy)
    const fy = gy - y0
    for (let x = 0; x < w; x++) {
      const gx = Math.max(0, Math.min(cols - 1.001, x / TILE - 0.5))
      const x0 = Math.floor(gx)
      const fx = gx - x0
      const o = (y * w + x) * 4
      for (let c = 0; c < 3; c++) {
        const p = (ty: number, tx: number) => best[(ty * cols + tx) * 3 + c]!
        const white = (p(y0, x0) * (1 - fx) + p(y0, x0 + 1) * fx) * (1 - fy) + (p(y0 + 1, x0) * (1 - fx) + p(y0 + 1, x0 + 1) * fx) * fy
        out[o + c] = (data[o + c]! / Math.max(30, white)) * 255
      }
      out[o + 3] = 255
    }
  }
  return { w, h, data: out }
}

// ---------- cutting it up ----------

/** 0 for bare paper, 1 for full ink. Yellow crayon counts too, because it is dark in blue. */
const inkAt = (p: Picture, x: number, y: number): number => {
  const i = (y * p.w + x) * 4
  return 1 - Math.min(p.data[i]!, p.data[i + 1]!, p.data[i + 2]!) / 255
}

/** Lifts the drawing off the paper: bare paper becomes clear, crayon keeps its own colour. */
function cutOut(page: Picture, left: number, top: number, size: number): Picture | null {
  const data = new Uint8ClampedArray(size * size * 4)
  let drawn = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = Math.max(0, Math.min(1, (inkAt(page, left + x, top + y) - 0.12) / 0.26))
      const cover = t * t * (3 - 2 * t)
      if (cover === 0) continue
      if (cover > 0.5) drawn++
      const from = ((top + y) * page.w + left + x) * 4
      const to = (y * size + x) * 4
      for (let c = 0; c < 3; c++) data[to + c] = 255 - (255 - page.data[from + c]!) / cover
      data[to + 3] = cover * 255
    }
  }
  return drawn > size * size * 0.002 ? { w: size, h: size, data } : null
}

/** The face with a circle round it, or null when none or two are circled. */
function circled(page: Picture, faces: (typeof ROWS)[number]['faces']): Face | null {
  const ink = faces.x.map((cx) => {
    // Counted by direction, so a stray line on one side does not pass for a circle.
    const around = new Uint8Array(24)
    for (let y = -RING.to; y <= RING.to; y++) {
      for (let x = -RING.to; x <= RING.to; x++) {
        const d = Math.hypot(x, y)
        if (d >= RING.from && d <= RING.to && inkAt(page, dots(cx + x), dots(faces.y + y)) > 0.3) around[Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * 23.999)] = 1
      }
    }
    return around.reduce((s, v) => s + v, 0)
  })
  const [first, second] = [...ink].sort((a, b) => b - a)
  return first! >= 12 && first! >= second! * 1.6 ? FACES[ink.indexOf(first!)]! : null
}

/** One written line in grey, on white. */
function lineOf(page: Picture, say: (typeof ROWS)[number]['say']): Picture | null {
  const [left, top, w, h] = [dots(say.x), dots(say.y), dots(say.w), dots(say.h)]
  const data = new Uint8ClampedArray(w * h * 4).fill(255)
  let written = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ink = inkAt(page, left + x, top + y)
      if (ink > 0.35) written++
      // The printed guide lines are pale, so they fade away here and handwriting stays.
      const o = (y * w + x) * 4
      data[o] = data[o + 1] = data[o + 2] = 255 * (1 - Math.max(0, Math.min(1, (ink - 0.2) * 1.5)))
    }
  }
  return written > 120 * Z * Z ? { w, h, data } : null
}
