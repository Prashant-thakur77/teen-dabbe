import type { ReactNode } from 'react'
import type { Picture } from '../stage/Crayon.tsx'
import { GUARD, STICK } from '../how/helpers.ts'
import { Crayon } from '../stage/Crayon.tsx'

/** His stick again, long enough for four boards. */
const POST: Picture = { w: 60, h: 2600, ground: 'transparent', floor: ['transparent', 2600], strokes: [
  { c: 2, w: 27, p: [27, 18, 31, 160, 28, 310, 33, 470, 29, 640, 32, 800, 27, 960, 31, 1130, 29, 1300, 32, 1486, 28, 1660, 31, 1840, 29, 2010, 33, 2190, 30, 2380, 31, 2590] },
] }
const HAND: Picture = { ...STICK, strokes: STICK.strokes.slice(1) }

/** The watchman holds up what the page will not do, one board for each. */
export function Signs({ boards }: { boards: ReactNode[] }) {
  return (
    <div className="signs">
      <div className="signs-man" aria-hidden="true"><Crayon picture={GUARD} /></div>
      <div className="signs-post" aria-hidden="true"><Crayon picture={POST} share={0.05} /></div>
      <ul>{boards.map((b, i) => <li key={i}>{b}</li>)}</ul>
      <div className="signs-hand" aria-hidden="true"><Crayon picture={HAND} wait={500} /></div>
    </div>
  )
}
