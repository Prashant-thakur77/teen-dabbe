import { useState } from 'react'
import { MOUTHS } from '../../shared/drawings.ts'
import { beatsIn, clip } from '../clips.ts'
import { Card } from '../print/Card.tsx'
import { POSED } from '../../shared/poses.ts'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { KingUnderMango } from './Mango.tsx'
import { BOXES, HERS, INKS, NAME } from './words.ts'

/** The whole story as four labels. Each can be heard in her language and in his. */
export function FourLabels() {
  const [tongue, setTongue] = useState<'hi' | 'ta'>('ta')
  const [at, setAt] = useState<number | null>(null)
  const { playing, play } = usePlayer()
  const id = (i: number, l = tongue) => (l === 'ta' ? `${BOXES[i]!.id}-ta` : BOXES[i]!.id)
  const hear = (i: number, l = tongue) => {
    setAt(i)
    play(clip(id(i, l))).catch(() => {})
  }
  const box = at === null ? null : BOXES[at]!
  return (
    <>
      <div className="tongues" role="group" aria-label="The language you hear">
        {(['ta', 'hi'] as const).map((l) => (
          <button key={l} type="button" aria-pressed={tongue === l} onClick={() => { setTongue(l); if (at !== null) hear(at, l) }}>
            {l === 'ta' ? <>In his Tamil</> : <>In her Hindi</>}
          </button>
        ))}
      </div>
      <ol className="four-cards">
        {BOXES.map((b, i) => (
          <li key={b.id}>
            <button type="button" className={at === i ? 'on' : ''} onClick={() => hear(i)} aria-label={`Box ${i + 1}: hear ${NAME[b.figure]}`}>
              <Card who={b.figure} ink={INKS[i]!} no={(i + 1) as 1 | 2 | 3 | 4} his={i === HERS}>
                {b.id === 'h3' && at !== i
                  ? <KingUnderMango />
                  : <Performer {...(at === i ? POSED[b.id]! : { drawing: b.drawing, mouth: MOUTHS[b.figure] })} face={at === i ? b.face : null} playing={at === i ? playing : null} />}
              </Card>
            </button>
          </li>
        ))}
      </ol>
      <div className="four-line" aria-live="polite">
        {box ? (
          <div className={`acts print as-${box.face}`}>
            <SpokenLine line={tongue === 'ta' ? box.tamil : box.line} lang={tongue === 'ta' ? 'ta-IN' : 'hi-IN'} beats={beatsIn(id(at!))} playing={playing} />
            <p className="second">{box.english}</p>
          </div>
        ) : <p className="lead"><Icon name="play" /> Tap a label and listen.</p>}
      </div>
    </>
  )
}
