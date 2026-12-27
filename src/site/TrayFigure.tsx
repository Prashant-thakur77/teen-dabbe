import { BODIES } from '../../shared/bodies.ts'
import { DRAWINGS } from '../../shared/drawings.ts'
import { MITHI } from '../../shared/mithi.ts'
import { NANA } from '../../shared/nana.ts'
import { NANI } from '../../shared/nani.ts'
import type { Drawing } from '../../shared/types.ts'
import { Performer } from '../stage/Performer.tsx'
import { MANGO } from './mango.ts'

/** Her red smile would not show on the red tray. */
const ON_RED: Drawing = { strokes: MITHI.strokes.map((s) => (s.c === 1 ? { ...s, c: 0 } : s)) }

const WHO: Record<string, Drawing> = { '/': DRAWINGS.king, '/play': BODIES.elephant.laugh.drawing, '/how': MANGO, '/voices': DRAWINGS.cat, '/families': NANA, '/results': DRAWINGS.elephant, '/make': ON_RED, '/try': NANI }

/** Somebody looks over the edge of a tray in the menu. Fetched when the menu is first opened. */
export default function TrayFigure({ of }: { of: string }) {
  return <span className="tray-figure"><Performer printed drawing={WHO[of]!} face={null} playing={null} atOnce /></span>
}
