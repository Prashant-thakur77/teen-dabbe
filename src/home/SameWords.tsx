import { useCallback, useState } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { NEUTRAL } from '../../shared/lines.ts'
import { FACES, type Face } from '../../shared/types.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

export function SameWords() {
  const line = NEUTRAL[0]!
  const [face, setFace] = useState<Face | 'plain' | null>(null)
  const { playing, play } = usePlayer()
  const faces = FACES.filter((f) => hasClip(`n1-${f}`))
  const say = useCallback((which: Face | 'plain') => {
    setFace(which)
    play(clip(`n1-${which}`)).catch(() => {})
  }, [play])
  if (faces.length === 0) return null
  const now = face === 'plain' ? null : face
  return (
    <section className="same" data-face={now ?? undefined} aria-labelledby="same">
      <div className="same-words">
        <h2 id="same">Same three words. Four faces.</h2>
        <blockquote className={`acts print as-${now ?? 'none'}`}>
          <SpokenLine line={line.line} lang="hi-IN" beats={face ? beatsIn(`n1-${face}`) : undefined} playing={playing} />
          <p className="second">{line.english}</p>
        </blockquote>
        <p className="lead">Only the voice changes. Tap a face and hear him say it.</p>
        <FacePicker label="Say it with this face" only={faces} chosen={now} keys={false} onPick={say} />
        <div className="row">
          {hasClip('n1-plain') && (
            <button type="button" className="quiet" aria-pressed={face === 'plain'} onClick={() => say('plain')}><Icon name="play" /> Now the plain voice, with no feeling</button>
          )}
          <a href="/results#ears">Can you tell the two voices apart?</a>
        </div>
      </div>
      <div className="figure">
        <Sun />
        <Shout playing={playing} />
        <Performer drawing={DRAWINGS.king} mouth={MOUTHS.king} face={now} playing={playing} />
      </div>
    </section>
  )
}
