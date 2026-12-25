import type { Point } from '../../shared/types.ts'

/**
 * Finds the figure someone touched in a picture. Works on a small see-through map of it, `size` dots wide.
 * Ink that nearly touches belongs together, and so do the eyes and mouth inside an outline.
 * Returns 1 for every dot of the figure.
 */
export function figureInPicture(ink: Uint8Array, size: number, touch: Point): Uint8Array {
  const wide = grow(ink, size, Math.max(1, Math.round(size * 0.012)))
  const label = new Int32Array(size * size)
  const parts: { x0: number; y0: number; x1: number; y1: number }[] = [{ x0: 0, y0: 0, x1: 0, y1: 0 }]
  for (let start = 0; start < size * size; start++) {
    if (!wide[start] || label[start]) continue
    const n = parts.length
    const b = { x0: size, y0: size, x1: 0, y1: 0 }
    const stack = [start]
    label[start] = n
    while (stack.length) {
      const at = stack.pop()!
      const x = at % size
      const y = (at - x) / size
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y)
      for (const next of [x + 1 < size ? at + 1 : -1, x > 0 ? at - 1 : -1, y + 1 < size ? at + size : -1, y > 0 ? at - size : -1]) {
        if (next >= 0 && wide[next] && !label[next]) {
          label[next] = n
          stack.push(next)
        }
      }
    }
    parts.push(b)
  }
  if (parts.length < 2) return ink.slice()

  const tx = (touch.x / 1000) * size
  const ty = (touch.y / 1000) * size
  let nearest = 1
  let best = Infinity
  for (let i = 0; i < size * size; i++) {
    if (!label[i]) continue
    const d = (i % size - tx) ** 2 + (Math.floor(i / size) - ty) ** 2
    if (d < best) {
      best = d
      nearest = label[i]!
    }
  }
  const inside = (a: number, b: number) => {
    const [p, q] = [parts[a]!, parts[b]!]
    const area = (r: typeof p) => (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1)
    const w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) + 1
    const h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) + 1
    return a !== b && w > 0 && h > 0 && (w * h) / area(p) > 0.8 && area(p) < area(q)
  }
  // From a mouth outward to the whole figure, then every small thing inside it.
  let whole = nearest
  for (let n = 1; n < parts.length; n++) if (inside(whole, n)) whole = n
  const mine = new Set([whole, nearest])
  for (let n = 1; n < parts.length; n++) if (inside(n, whole)) mine.add(n)
  const out = new Uint8Array(size * size)
  for (let i = 0; i < size * size; i++) if (label[i] && mine.has(label[i]!)) out[i] = 1
  return out
}

function grow(ink: Uint8Array, size: number, by: number): Uint8Array {
  const out = new Uint8Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (ink[y * size + x])
        for (let dy = -by; dy <= by; dy++)
          for (let dx = -by; dx <= by; dx++) {
            const nx = x + dx
            const ny = y + dy
            if (nx >= 0 && ny >= 0 && nx < size && ny < size) out[ny * size + nx] = 1
          }
  return out
}
