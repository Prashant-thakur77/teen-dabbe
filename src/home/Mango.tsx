import { HOME } from '../../shared/lines.ts'
import { FOUND, KINGS } from '../../shared/poses.ts'
import { clip } from '../clips.ts'
import { MANGO } from '../site/mango.ts'
import type { Playing } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { useSeen } from '../ui/useSeen.ts'
import { usePlayer } from '../usePlayer.ts'

const IN_THE_HAT = { strokes: FOUND }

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

/** Box three: he throws his head back and laughs, and the mango comes down behind the rim of his own hat. */
export function KingUnderMango({ playing }: { playing: Playing | null }) {
  const [box, seen] = useSeen<HTMLSpanElement>(0.6)
  return (
    <>
      <Performer printed {...KINGS.laugh} face="laugh" playing={playing} />
      <span ref={box} className={`falls${seen ? ' seen' : ''}`}><span className="to-rim"><span><Performer drawing={IN_THE_HAT} face={null} playing={null} /></span></span></span>
    </>
  )
}
