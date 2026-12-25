/** Where everything is on the printed page, in dots. The page that prints it and the code that reads a photo of it share this. */
export const SHEET = {
  w: 1240,
  h: 1754,
  /** Centres of the four black corner squares, clockwise from the top left. */
  corners: [{ x: 66, y: 66 }, { x: 1174, y: 66 }, { x: 1174, y: 1688 }, { x: 66, y: 1688 }],
  corner: 56,
  /** A small square beside the top left corner. It says which way is up. */
  up: { x: 146, y: 66, size: 28 },
} as const

export const ROWS = [0, 1, 2].map((i) => {
  const y = 140 + i * 510
  return {
    draw: { x: 120, y, size: 460 },
    say: { x: 630, y: y + 46, w: 490, h: 190 },
    faces: { y: y + 324, x: [690, 812, 934, 1056], r: 42 },
  }
})
/** A circle drawn by hand around a face lands between these two distances from its middle. */
export const RING = { from: 48, to: 76 } as const

/** A photo is made this long at most before it is read. */
export const PHOTO = 2400
/** One written line, as a picture, may weigh this much. */
export const WRITTEN_BYTES = 400_000
/** Names of the three pictures, so each answer finds its box. */
export const writtenName = (box: number): string => `line-${box + 1}.png`
