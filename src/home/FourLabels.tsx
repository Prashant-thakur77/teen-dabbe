import { useRef, useState } from 'react'
import { beatsIn, clip } from '../clips.ts'
import { Card } from '../print/Card.tsx'
import { POSED } from '../../shared/poses.ts'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { lessMotion } from '../ui/motion.ts'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { KingUnderMango } from './Mango.tsx'
import { BOXES, HERS, INKS, NAME } from './words.ts'

/** The whole story as four labels. Each can be heard in her language and in his. */
export function FourLabels() {
  const [tongue, setTongue] = useState<'hi' | 'ta'>('ta')
  const [at, setAt] = useState<number | null>(null)
  const { playing, play } = usePlayer()
  /** On a phone the labels stand in a row that is pushed sideways. The squares below say which one is in front. */
  const row = useRef<HTMLOListElement>(null)
  const [near, setNear] = useState(0)
  const passed = () => {
    const el = row.current!
    const room = el.scrollWidth - el.clientWidth
    if (room > 0) setNear(Math.round((el.scrollLeft / room) * (BOXES.length - 1)))
  }
  const bring = (i: number) => row.current!.children[i]!.scrollIntoView({ inline: 'start', block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' })
  const id = (i: number, l = tongue) => (l === 'ta' ? `${BOXES[i]!.id}-ta` : BOXES[i]!.id)
  const hear = (i: number, l = tongue) => {
    setAt(i)
    play(clip(id(i, l))).catch(() => {})
  }
  return (
    <>
      <div className="four-how">
        <p className="lead"><Icon name="play" /> Tap a label and listen.</p>
        <div className="tongues" role="group" aria-label="The language you hear">
          {(['ta', 'hi'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={tongue === l} onClick={() => { setTongue(l); if (at !== null) hear(at, l) }}>
              {l === 'ta' ? <>In his Tamil</> : <>In her Hindi</>}
            </button>
          ))}
        </div>
      </div>
      <ol className="four-cards" ref={row} onScroll={passed}>
        {BOXES.map((b, i) => {
          const now = at === i ? playing : null
          const line = tongue === 'ta' ? b.tamil : b.line
          return (
            <li key={b.id}>
              <button type="button" className={at === i ? 'on' : ''} onClick={() => hear(i)}>
                <span className="unseen">Hear {NAME[b.figure]}.</span>
                <Card who={b.figure} ink={INKS[i]!} face={b.face} no={(i + 1) as 1 | 2 | 3 | 4} his={i === HERS} line={
                  <div className={`acts print as-${b.face}${line.length > 40 ? ' longest' : line.length > 21 ? ' long' : ''}`}>
                    <SpokenLine line={line} lang={tongue === 'ta' ? 'ta-IN' : 'hi-IN'} beats={beatsIn(id(i))} playing={now} />
                    <p className="second">{b.english}</p>
                  </div>
                }>
                  {b.id === 'h3' ? <KingUnderMango playing={now} /> : <Performer printed {...POSED[b.id]!} face={b.face} playing={now} />}
                </Card>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="four-at" role="group" aria-label="Which label is in front" onKeyDown={(e) => {
        const to = near + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)
        if (to === near || !BOXES[to]) return
        e.preventDefault()
        bring(to)
        ;(e.currentTarget.children[to] as HTMLElement).focus()
      }}>{BOXES.map((b, i) => <button key={b.id} type="button" aria-label={`Label ${i + 1} of ${BOXES.length}`} aria-current={i === near} onClick={() => bring(i)} />)}</div>
    </>
  )
}
