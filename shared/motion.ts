import type { Face } from './types.ts'

/** How a figure is moved for one frame. Distances are on the 1000 board, turning in radians. */
export type Pose = { dx: number; dy: number; sx: number; sy: number; turn: number; bold: number }

const STILL: Pose = { dx: 0, dy: 0, sx: 1, sy: 1, turn: 0, bold: 0 }

/** How a child's own drawing stands once its feeling is known. A ready drawing has a body for that already. */
const STANDS: Record<Face, Pose> = {
  angry: { ...STILL, sx: 1.08, sy: 1.08, turn: 0.052 },
  sad: { ...STILL, sx: 0.94, sy: 0.94, turn: -0.105 },
  laugh: { ...STILL, turn: 0.035 },
  whisper: { ...STILL, sx: 0.88, sy: 0.88, turn: 0.05 },
}

/** The same figure, standing in its feeling. While it speaks a sad or whispering one already does. */
export function standing(p: Pose, face: Face, speaks: boolean): Pose {
  if (speaks && (face === 'sad' || face === 'whisper')) return p
  const s = STANDS[face]
  return { ...p, sx: p.sx * s.sx, sy: p.sy * s.sy, turn: p.turn + s.turn }
}

/**
 * `face` is null until the guess is made. Then every figure moves the same way, by loudness alone,
 * so the picture never gives the answer away.
 */
export function pose(face: Face | null, level: number, seconds: number, calm = false): Pose {
  const l = Math.max(0, Math.min(1, level))
  if (calm) return { ...STILL, bold: l * 5 }
  if (face === null) {
    return { ...STILL, sx: 1 + l * 0.04, sy: 1 + l * 0.07, dy: -l * 8, bold: l * 3 }
  }
  switch (face) {
    case 'angry':
      return { dx: Math.sin(seconds * 58) * 20 * l, dy: -l * 12, sx: 1 + l * 0.13, sy: 1 + l * 0.17, turn: Math.sin(seconds * 41) * 0.035 * l, bold: l * 9 }
    case 'sad':
      return { dx: Math.sin(seconds * 1.6) * 8, dy: 16 + l * 14, sx: 1 + l * 0.03, sy: 0.93 - l * 0.05, turn: -0.07 - Math.sin(seconds * 1.6) * 0.025, bold: 0 }
    case 'laugh': {
      const hop = Math.abs(Math.sin(seconds * 13))
      return { dx: 0, dy: -hop * 52 * l, sx: 1 + (1 - hop) * 0.09 * l, sy: 1 + (hop - 0.4) * 0.13 * l, turn: Math.sin(seconds * 6.5) * 0.09 * l, bold: l * 2 }
    }
    case 'whisper':
      return { dx: 22 + l * 8, dy: 8, sx: 0.82 + l * 0.02, sy: 0.82 + l * 0.02, turn: 0.1 + Math.sin(seconds * 2.2) * 0.012, bold: 0 }
  }
}
