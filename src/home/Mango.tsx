import { DRAWINGS, HAT_MANGO, MOUTHS } from '../../shared/drawings.ts'
import { HOME } from '../../shared/lines.ts'
import { clip } from '../clips.ts'
import { MANGO } from '../site/mango.ts'
import { Performer } from '../stage/Performer.tsx'
import { useSeen } from '../ui/useSeen.ts'
import { usePlayer } from '../usePlayer.ts'

const IN_THE_HAT = { strokes: HAT_MANGO }

/** The mango the king asks for in box one. It rolls over the heads of four kings as the page is scrolled, and none of them looks up. */
export function RollingMango() {
  const { playing, play } = usePlayer()
  return (
    <div className="rolls" aria-hidden="true">
      <span className={`rolls-on${playing ? ' hops' : ''}`} onClick={() => void play(clip(HOME[0]!.id)).catch(() => {})}>
        <span className="rolls-hop"><span className="rolls-turn"><Performer drawing={MANGO} face={null} playing={null} atOnce /></span></span>
      </span>
    </div>
  )
}

/** Box three: the mango comes down into the king's own hat when the label is in sight. */
export function KingUnderMango() {
  const [box, seen] = useSeen<HTMLSpanElement>(0.6)
  return (
    <>
      <Performer drawing={DRAWINGS.king} mouth={MOUTHS.king} face={null} playing={null} />
      <span ref={box} className={`falls${seen ? ' seen' : ''}`}><span><Performer drawing={IN_THE_HAT} face={null} playing={null} /></span></span>
    </>
  )
}
