/** The red section on one sheet, 1268 by 460: where the three boxes stand, and the yellow line that runs through them. */
export type Place = { x: number; y: number; w: number; h: number }
export const SHEET = { w: 1268, h: 460 }
export const PLACES: readonly [Place, Place, Place] = [
  { x: 0, y: 78, w: 290, h: 382 },
  { x: 344, y: 0, w: 440, h: 460 },
  { x: 838, y: 50, w: 430, h: 410 },
]
/** Who stands in each box: how big the drawing board is, and the middle and the feet of the figure on it. */
export const STANDS = [
  { size: 335, feet: 0.951 },
  { size: 380, feet: 0.88 },
  { size: 345, feet: 0.952 },
] as const
/** Buttons and ticks have a strip of their own under the feet. */
export const STRIP = 72

/** A line through all points, as a hand draws it in one go. */
export function through(all: readonly (readonly [number, number])[]): string {
  const at = (i: number) => all[Math.min(all.length - 1, Math.max(0, i))]!
  const r = (n: number) => Math.round(n * 10) / 10
  return all.slice(1).reduce((d, [x, y], k) => {
    const [a, b, c] = [at(k - 1), at(k), at(k + 2)]
    return `${d}C${r(b[0] + (x - a[0]) / 6)} ${r(b[1] + (y - a[1]) / 6)} ${r(x - (c[0] - b[0]) / 6)} ${r(y - (c[1] - b[1]) / 6)} ${x} ${y}`
  }, `M${at(0).join(' ')}`)
}

/** Out of her mouth, round her head, with her words on its back, and into the king's mouth. */
const HERS_ALL: [number, number][] = [[147, 236], [113, 252], [62, 246], [28, 206], [28, 162], [58, 141], [116, 147], [174, 140], [232, 147], [276, 141], [308, 160], [324, 214], [350, 262], [400, 272], [465, 263], [522, 251], [560, 242]]
export const HERS = through(HERS_ALL)
/** Out of his mouth, over the crown, and round into her grandfather's ear. */
const HIS_ALL: [number, number][] = [[560, 242], [516, 222], [460, 227], [400, 214], [366, 172], [362, 122], [392, 89], [464, 95], [544, 87], [624, 95], [704, 87], [770, 93], [812, 91], [846, 109], [884, 121], [950, 114], [1030, 122], [1100, 114], [1170, 121], [1226, 124], [1249, 158], [1222, 190], [1137, 196]]
export const HIS = through(HIS_ALL)

/** The same line on a phone, where the boxes stand under each other: it leaves a box at the side, runs down the margin and turns into the next one. */
const MIDDLE = PLACES[1].x + PLACES[1].w / 2
const turned = (all: [number, number][]) => all.map(([x, y]): [number, number] => [2 * MIDDLE - x, y])
const IN_BOX = [
  HERS_ALL.slice(0, 10),
  [...turned(HERS_ALL.slice(13, 16)), ...turned(HIS_ALL.slice(0, 12))],
  HIS_ALL.slice(14),
]
/** How round the line turns between a box and the margin, in pixels. */
const TURN = 28

export type Room = { x: number; y: number; w: number }
/** One piece of the line, and how far down it begins and ends. */
export type Piece = { d: string; from: number; to: number }

/** `rooms` are the three boxes as they stand on the sheet, `left` and `right` the two margins. */
export function down(rooms: readonly Room[], left: number, right: number): Piece[] {
  const [one, two, three] = IN_BOX.map((points, i) => {
    const { x, y, w } = rooms[i]!
    const { x: px, y: py, w: pw } = PLACES[i]!
    return points.map(([a, b]): [number, number] => [x + ((a - px) * w) / pw, y + ((b - py) * w) / pw])
  }) as [[number, number][], [number, number][], [number, number][]]
  /** Down one margin, with a round corner at both ends. */
  const margin = ([ax, ay]: [number, number], x: number, [bx, by]: [number, number]): Piece =>
    ({ d: `M${ax} ${ay}Q${x} ${ay} ${x} ${ay + TURN}L${x} ${by - TURN}Q${x} ${by} ${bx} ${by}`, from: ay, to: by })
  const inside = (points: [number, number][]): Piece => ({ d: through(points), from: points[0]![1], to: points.at(-1)![1] })
  return [inside(one), margin(one.at(-1)!, right, two[0]!), inside(two), margin(two.at(-1)!, left, three[0]!), inside(three)]
}
