import { useId, useState } from 'react'
import { STROKES } from '../../shared/drawings.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { Performer } from '../stage/Performer.tsx'

const only = (keep: (c: number) => boolean) => ({ strokes: STROKES.king.filter((s) => keep(s.c)) })
const KEY = only((c) => c === 0)
const RED = only((c) => c === 1 || c === 2 || c === 5)
const BLUE = only((c) => c === 3 || c === 4)

/** The king's label as four printing plates. Pull them apart, push them together. */
export function Plates() {
  const [apart, setApart] = useState(62)
  const id = useId()
  return (
    <div className="plates-desk">
      <div className="plates" style={{ '--apart': apart / 100 } as React.CSSProperties} aria-hidden="true">
        <div className="plate sun"><Rays /><Sun /></div>
        <div className="plate red"><Performer drawing={RED} face={null} playing={null} /></div>
        <div className="plate blue"><Performer drawing={BLUE} face={null} playing={null} /></div>
        <div className="plate key"><Performer drawing={KEY} face={null} playing={null} /></div>
      </div>
      <div className="plates-pull">
        <label htmlFor={id}>Pull the plates apart</label>
        <input id={id} type="range" min={0} max={100} value={apart} onChange={(e) => setApart(Number(e.target.value))} />
      </div>
    </div>
  )
}
