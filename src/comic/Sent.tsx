import type { ReactNode } from 'react'
import type { HiddenBox } from '../../shared/types.ts'
import { Felt } from '../stage/Felt.tsx'
import { useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { SKIN } from '../ui/faceArt.ts'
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
      {mine ? <Ask key="sent" of="sent" big /> : <h1>{t.fourHere}</h1>}
      {four && (
        <div className="sent-box">
          <div className="paper">
            <Burst face={face} mouth={four.mouth} />
            <Felt atOnce drawing={four.drawing} mouth={four.mouth} face={face} playing={null} />
            <Stamp face={face} />
          </div>
        </div>
      )}
      {four && (
        <div className="all-four" aria-hidden="true">
          {boxes.map((b) => (
            <span key={b.n} style={b.truth?.meant ? { '--skin': SKIN[b.truth.meant] } as React.CSSProperties : undefined}>
              <Felt tiny atOnce drawing={b.drawing} mouth={b.mouth} face={b.truth?.meant ?? null} playing={null} />
            </span>
          ))}
        </div>
      )}
      {count && <p>{count}</p>}
      <div className="sent-ways">{children}</div>
    </section>
  )
}
