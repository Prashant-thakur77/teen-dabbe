import { useCallback, useState } from 'react'
import { NEUTRAL } from '../../shared/lines.ts'
import { KINGS } from '../../shared/poses.ts'
import { FACES, type Face } from '../../shared/types.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { en } from '../text/en.ts'
import { HINDI } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { useSeen } from '../ui/useSeen.ts'
import { usePlayer } from '../usePlayer.ts'
import { RollingMango } from './Mango.tsx'

const LINE = NEUTRAL[0]!
const faces = FACES.filter((f) => hasClip(`n1-${f}`))

/** Where the four labels begin, in hundredths of the row: the one that speaks takes two fifths of it. */
const begins = (i: number, on: number) => (on < 0 ? i * 25 : i * 20 + (i > on ? 20 : 0))
const wide = (i: number, on: number) => (on < 0 ? 25 : i === on ? 40 : 20)

/** One line, four labels. The king on each is what the voice does with it. */
export function SameWords() {
  const [face, setFace] = useState<Face | 'plain' | null>(null)
  const { playing, play } = usePlayer()
  const [row, seen] = useSeen<HTMLDivElement>(0.25)
  const say = useCallback((which: Face | 'plain') => {
    setFace(which)
    play(clip(`n1-${which}`)).catch(() => {})
  }, [play])
  if (faces.length === 0) return null
  const on = faces.indexOf(face as Face)
  return (
    <section className="same" aria-labelledby="same">
      <div className="same-top">
        <h2 id="same"><span>Same three words.</span> <span>Four faces.</span></h2>
        <p className="lead">“{LINE.english}” Only the voice changes. Tap a king and hear him say it.</p>
      </div>
      <RollingMango />
      <div ref={row} className={`kings${seen ? ' seen' : ''}`} role="group" aria-label="Say it with this face" style={{ '--cols': faces.map((_, i) => `${wide(i, on)}fr`).join(' ') } as React.CSSProperties}>
        {faces.map((f, i) => (
          <button key={f} type="button" className="king" data-face={f} aria-pressed={face === f} onClick={() => say(f)} style={{ '--x': begins(i, on), '--w': wide(i, on), '--i': i } as React.CSSProperties}>
            <span className="king-label">
              <span className="king-stage" aria-hidden="true">
                <Rays />
                <span className="figure">
                  <Sun />
                  <Shout playing={face === f ? playing : null} />
                  <Performer printed drawing={KINGS[f].drawing} mouth={KINGS[f].mouth} face={f} playing={face === f ? playing : null} />
                </span>
              </span>
              <span className="grass" aria-hidden="true" />
              <span className="king-name"><b>{en.faces[f]}</b> <b lang="hi" className="print">{HINDI[f]}</b></span>
              <span className={`king-line acts print as-${f}`}><SpokenLine line={LINE.line} lang="hi-IN" beats={beatsIn(`n1-${f}`)} playing={face === f ? playing : null} /></span>
            </span>
          </button>
        ))}
      </div>
      <div className="row same-foot">
        {hasClip('n1-plain') && (
          <button type="button" className="quiet" aria-pressed={face === 'plain'} onClick={() => say('plain')}><Icon name="play" /> Now the plain voice, with no feeling</button>
        )}
        <a href="/results#ears">Can you tell the two voices apart?</a>
      </div>
    </section>
  )
}
