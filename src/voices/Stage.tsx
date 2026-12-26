import { useCallback, useState } from 'react'
import { VOICES, type Face, type VoiceId } from '../../shared/types.ts'
import { BOARD, STANDS } from '../../shared/voices.ts'
import { beatsIn, clip } from '../clips.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

const INK: Record<VoiceId, string> = { raja: 'king', billi: 'cat', dost: 'elephant', daadi: 'mango' }

/** Four voices side by side. The king has already stepped forward: pick a face, and he speaks that way. */
export function Stage() {
  const [who, setWho] = useState<VoiceId>('raja')
  const [face, setFace] = useState<Face>('laugh')
  const [spoke, setSpoke] = useState(false)
  const { playing, play } = usePlayer()
  const say = useCallback((v: VoiceId, f: Face) => {
    setWho(v)
    setFace(f)
    setSpoke(true)
    play(clip(`${BOARD.find((b) => b.voice === v)!.id}-${f}`)).catch(() => {})
  }, [play])
  const line = BOARD.find((b) => b.voice === who)!
  return (
    <section className="cast" aria-labelledby="cast">
      <h1 id="cast">Four voices. Four faces each.</h1>
      <ul className="cast-row">
        {VOICES.map((v, i) => {
          const on = spoke && who === v
          return (
            <li key={v} data-ink={INK[v]} data-face={on ? face : undefined} style={{ '--i': i } as React.CSSProperties}>
              <button type="button" aria-pressed={who === v} onClick={() => say(v, face)}>
                <Rays />
                {on && <span key={face} className="reprint" aria-hidden="true"><Rays /></span>}
                <span className="figure">
                  <Sun />
                  <Shout playing={on ? playing : null} />
                  <Performer printed drawing={STANDS[v].drawing} mouth={STANDS[v].mouth} face={on ? face : null} playing={on ? playing : null} drawIn />
                </span>
                <span className="cast-name">{STANDS[v].name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="cast-desk">
        <div className={`acts print as-${spoke ? face : 'none'}`} aria-live="polite">
          {spoke ? (
            <>
              <SpokenLine line={line.line} lang="hi-IN" beats={beatsIn(`${line.id}-${face}`)} playing={playing} />
              <p className="second">{line.english}</p>
            </>
          ) : <p className="lead">The king has stepped forward. Pick a face, and that is how he says his one small sentence. Or tap somebody else.</p>}
        </div>
        <FacePicker label="How they say it" chosen={spoke ? face : null} onPick={(f) => say(who, f)} />
      </div>
    </section>
  )
}
