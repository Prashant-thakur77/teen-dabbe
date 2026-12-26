/** The hand behind the printed side: the same uneven rays, frames and strokes every time, given back as SVG path text. */
const hand = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const f = (v: number) => String(Math.round(v * 10) / 10)

/** Sun rays from one point outwards. `from` leaves a bare middle, `share` is how much of the circle is ink. */
export function rays(cx: number, cy: number, r: number, n: number, seed = 7, share = 0.5, from = 0): string {
  const go = hand(seed)
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = ((i + (go() - 0.5) * 0.16) / n) * Math.PI * 2
    const w = ((Math.PI * 2) / n) * share * (0.86 + go() * 0.28)
    const at = (angle: number, far: number) => `${f(cx + Math.cos(angle) * far)} ${f(cy + Math.sin(angle) * far)}`
    d += from ? `M${at(a, from)}L${at(a, r)}L${at(a + w, r)}L${at(a + w, from)}Z` : `M${f(cx)} ${f(cy)}L${at(a, r)}L${at(a + w, r)}Z`
  }
  return d
}

/** A closed box drawn by hand: the sides bow a little and the corners never quite match. */
export function box(x: number, y: number, w: number, h: number, wob = 2.2, seed = 3, r = 0): string {
  const go = hand(seed)
  const j = () => (go() - 0.5) * 2 * wob
  const side = (x0: number, y0: number, x1: number, y1: number) => {
    const k = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 90))
    let d = ''
    for (let i = 1; i <= k; i++) {
      const t = i / k
      const m = (i - 0.5) / k
      const end = i < k ? 0.6 : 0
      d += `Q${f(x0 + (x1 - x0) * m + j())} ${f(y0 + (y1 - y0) * m + j())} ${f(x0 + (x1 - x0) * t + j() * end)} ${f(y0 + (y1 - y0) * t + j() * end)}`
    }
    return d
  }
  const [X, Y] = [x + w, y + h]
  return `M${f(x + r)} ${f(y)}${side(x + r, y, X - r, y)}Q${f(X)} ${f(y)} ${f(X)} ${f(y + r)}${side(X, y + r, X, Y - r)}Q${f(X)} ${f(Y)} ${f(X - r)} ${f(Y)}${side(X - r, Y, x + r, Y)}Q${f(x)} ${f(Y)} ${f(x)} ${f(Y - r)}${side(x, Y - r, x, y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`
}

/** Tufts of printed grass along a line. */
export function grass(x0: number, x1: number, y: number, step = 26, tall = 26, seed = 5): string {
  const go = hand(seed)
  let d = ''
  for (let x = x0; x < x1; x += step * (0.7 + go() * 0.6)) {
    for (let i = 0, many = 4 + go() * 3; i < many; i++) {
      const a = (go() - 0.5) * 1.5
      const l = tall * (0.5 + go() * 0.6)
      const at = x + (go() - 0.5) * 12
      const w = 2.4 + go() * 1.8
      const lean = Math.sin(a) * l
      d += `M${f(at - w)} ${f(y)}Q${f(at - w / 2 + lean * 0.4)} ${f(y - l * 0.6)} ${f(at + lean)} ${f(y - Math.cos(a) * l)}Q${f(at + w / 2 + lean * 0.4)} ${f(y - l * 0.5)} ${f(at + w)} ${f(y)}Z`
    }
  }
  return d
}

/** A round shape cut by hand. */
export function disc(cx: number, cy: number, r: number, seed = 9): string {
  const go = hand(seed)
  const n = 16
  const at = Array.from({ length: n }, (_, i) => [((i + (go() - 0.5) * 0.2) / n) * Math.PI * 2, r * (0.976 + go() * 0.046)] as const)
  const point = ([a, far]: readonly [number, number]) => [cx + Math.cos(a) * far, cy + Math.sin(a) * far] as const
  const reach = (4 / 3) * Math.tan(Math.PI / (2 * n))
  let d = `M${point(at[0]!).map(f).join(' ')}`
  at.forEach((a, i) => {
    const b = at[(i + 1) % n]!
    const [x0, y0] = point(a)
    const [x1, y1] = point(b)
    const turn = (angle: number, far: number) => [-Math.sin(angle) * far * reach, Math.cos(angle) * far * reach] as const
    const [ax, ay] = turn(...a)
    const [bx, by] = turn(...b)
    d += `C${f(x0 + ax)} ${f(y0 + ay)} ${f(x1 - bx)} ${f(y1 - by)} ${f(x1)} ${f(y1)}`
  })
  return `${d}Z`
}

const RAYS = Array.from({ length: 44 }, (_, i) => ((i * 7919) % 97) / 97)
/** Teeth of ink around the disc, except where he stands. The louder he is, the broader they get. They never reach further than a sixth of the disc, so they stay off the words beside it. `at` is the time in seconds. */
export function shout(loud: number, at: number, r = 100): string {
  return RAYS.map((own, i) => {
    const a = ((i + own * 0.3) / RAYS.length) * Math.PI * 2
    if (a > Math.PI / 6 && a < (Math.PI * 5) / 6) return ''
    const beat = loud * (0.45 + 0.55 * Math.abs(Math.sin(at * 9 + own * 21)))
    const [from, to, w] = [r * 1.04, r * Math.min(1.16, 1.09 + own * 0.03 + beat * 0.07), 0.021 + beat * 0.03]
    const p = (angle: number, far: number) => `${f(Math.cos(angle) * far)} ${f(Math.sin(angle) * far)}`
    return `M${p(a - w, from)}L${p(a, to)}L${p(a + w, from)}Z`
  }).join('')
}
