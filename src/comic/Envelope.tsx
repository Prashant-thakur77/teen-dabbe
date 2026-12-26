import type { CSSProperties, ReactNode } from 'react'
import type { Names } from '../../shared/names.ts'
import type { HiddenBox } from '../../shared/types.ts'
import { Performer } from '../stage/Performer.tsx'
import { Postage } from '../ui/Postage.tsx'
import './envelope.css'

/** From the tap until the first box: it unfolds, and it stays open for a moment. */
export const UNFOLD = 1250

/** How many letters wide a name is, so that a long one is written smaller. A Latin letter is a good half of an Indian one. */
const wide = (name: string) => [...new Intl.Segmenter().segment(name)].reduce((n, { segment }) => n + (/^[\u0900-\u0dff]/.test(segment) ? 1.04 : 0.6), 0)

type Props = {
  boxes: (Pick<HiddenBox, 'drawing' | 'mouth'> & { n: number })[]
  names: Names | undefined
  /** Her boxes come out of it, or go into it. */
  move?: 'opening' | 'closing' | undefined
  onOpen?(): void
  /** What else is written or stamped on the front. */
  children?: ReactNode
}

/** The comic arrives as a blue letter with her drawing on the stamp. Opened, it is her three boxes. A tap on the letter does what the button under it does. On her side it is folded first. */
export function Envelope({ boxes, names, move, onOpen, children }: Props) {
  const [stamp] = boxes
  return (
    <div className={`envelope${move ? ` ${move}` : ''}`} aria-hidden="true" onClick={onOpen}>
      {boxes.map((b) => (
        <div key={b.n} className="env-fold"><div className="env-box"><Performer atOnce drawing={b.drawing} face={null} playing={null} /></div></div>
      ))}
      <div className="env-front">
        <p className="env-from">{names?.from}</p>
        <p className="env-to" style={{ '--wide': Math.max(1, wide(names?.to ?? '')) } as CSSProperties}>{names?.to || <svg viewBox="0 0 250 56"><path d="M6 44C14 8 30 4 26 30s16 22 26-2 22-20 18 4 18 18 28-4 20-14 16 6 20 14 30-6 20-12 18 6 22 10 34-4 20-6 34 2" /></svg>}</p>
        {stamp && <Postage whole first drawing={stamp.drawing} mouth={stamp.mouth} />}
        {children}
      </div>
    </div>
  )
}
