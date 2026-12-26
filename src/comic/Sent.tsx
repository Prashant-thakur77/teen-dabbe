import type { ReactNode } from 'react'
import type { HiddenBox } from '../../shared/types.ts'
import { Felt } from '../stage/Felt.tsx'
import { Performer } from '../stage/Performer.tsx'
import { useBody } from '../stage/useBody.ts'
import { useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { SKIN } from '../ui/faceArt.ts'
import { fitted } from '../ui/Postage.tsx'
import { Burst, Mood, Stamp } from '../ui/Reveal.tsx'
import './sent.css'

type Props = {
  boxes: HiddenBox[]
  four: HiddenBox | undefined
  /** Sent from this phone. Somebody else with the link only hears that box four is here. */
  mine: boolean
  count: string | false
  children: ReactNode
}

/** Box four is on its way. The page keeps the ink of the feeling it was told with, the drawing lands in the middle, and below it stands the whole comic. */
export function Sent({ boxes, four, mine, count, children }: Props) {
  const t = useText()
  const face = four?.truth?.meant ?? null
  return (
    <section className="sent">
      <Mood face={face} mouth={four?.mouth} />
      {four && <div className="sent-seen">
        <div className="sent-box">
          <div className="paper">
            <Burst face={face} mouth={four.mouth} />
            <Felt atOnce drawing={four.drawing} mouth={four.mouth} face={face} playing={null} />
            <Stamp face={face} />
          </div>
        </div>
        <div className="all-four" aria-hidden="true">
          {boxes.map((b) => <Small key={b.n} box={b} />)}
        </div>
      </div>}
      <div className="sent-said">
        {mine ? <Ask key="sent" of="sent" big /> : <h1>{t.fourHere}</h1>}
        {count && <p>{count}</p>}
        <div className="sent-ways">{children}</div>
      </div>
    </section>
  )
}

/** One box of the four, with all that is drawn in it, tears too. */
function Small({ box }: { box: HiddenBox }) {
  const face = box.truth?.meant ?? null
  const body = useBody(box.drawing, box.mouth, face)
  return (
    <span style={face ? { '--skin': SKIN[face] } as React.CSSProperties : undefined}>
      <i style={fitted(body.drawing)}><Performer {...body} tiny atOnce face={face} playing={null} /></i>
    </span>
  )
}
