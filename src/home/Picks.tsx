import { useState } from 'react'
import type { Drawing, Face } from '../../shared/types.ts'
import { BOARD } from '../../shared/voices.ts'
import { clip } from '../clips.ts'
import { Rays } from '../print/Label.tsx'
import { Performer } from '../stage/Performer.tsx'
import { useBody } from '../stage/useBody.ts'
import { FacePicker } from '../ui/faces.tsx'
import { usePlayer } from '../usePlayer.ts'
import './picks.css'

/** Somebody a child of four would draw. Nothing about it is ready made: it gets its face the way her own drawings do. */
const SOMEBODY: Drawing = {
  strokes: [
    { c: 1, w: 26, p: [506, 118, 430, 128, 368, 176, 340, 250, 352, 330, 402, 392, 480, 420, 566, 408, 630, 356, 658, 282, 644, 200, 592, 142, 520, 116, 488, 122] },
    { c: 1, w: 26, p: [498, 420, 506, 500, 496, 590, 502, 680] },
    { c: 1, w: 26, p: [318, 498, 400, 540, 500, 534, 604, 548, 688, 484] },
    { c: 1, w: 26, p: [500, 678, 446, 780, 384, 884] },
    { c: 1, w: 26, p: [502, 680, 566, 776, 612, 890] },
    { c: 1, w: 34, p: [436, 246, 439, 250] },
    { c: 1, w: 34, p: [560, 240, 563, 244] },
    { c: 1, w: 26, p: [434, 332, 500, 340, 566, 328] },
  ],
}
const MOUTH = { x: 500, y: 338 }
const SAYS = BOARD.find((b) => b.voice === 'billi')!

/** Step three of the evening, to try: a tap lends the drawing a face, and it says its line that way. */
export default function Picks() {
  const { playing, play } = usePlayer()
  const [face, setFace] = useState<Face>('angry')
  const [tapped, setTapped] = useState(0)
  const body = useBody(SOMEBODY, MOUTH, face)
  const say = (f: Face) => {
    setFace(f)
    setTapped((n) => n + 1)
    play(clip(`${SAYS.id}-${f}`)).catch(() => {})
  }
  return (
    <div className="picks">
      <div className="picks-paper">
        {tapped > 0 && <div key={tapped} className="picks-ink" data-face={face} aria-hidden="true"><Rays /></div>}
        <Performer printed={tapped > 0} {...body} face={face} playing={playing} />
      </div>
      <FacePicker keys={false} label={`How the drawing says “${SAYS.english}”`} chosen={tapped ? face : null} onPick={say} />
    </div>
  )
}
