import { useRef, useState } from 'react'
import { WAYS } from '../../shared/play.ts'
import { FACES, type Face } from '../../shared/types.ts'
import { BOARD, STANDS } from '../../shared/voices.ts'
import { storyOf } from '../../shared/ways.ts'
import { clip } from '../clips.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { FaceIcon } from '../ui/faces.tsx'
import { en } from '../text/en.ts'
import { Icon } from '../ui/icons.tsx'
import { lessMotion } from '../ui/motion.ts'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { standing } from './cast.ts'

type Three = [Face, Face, Face]
const LINES = BOARD.slice(1)
const INKS = ['cat', 'elephant', 'mango'] as const

/** Three boxes whose lines never change. She who picks the faces decides what story it is. */
export function Director() {
  const [faces, setFaces] = useState<Three>(['whisper', 'laugh', 'angry'])
  const [now, setNow] = useState<number | null>(null)
  const [told, setTold] = useState<string | null>(null)
  const [heard, setHeard] = useState<ReadonlySet<string>>(new Set())
  const { playing, play, stop } = usePlayer()
  const run = useRef(0)
  const row = useRef<HTMLOListElement>(null)
  const end = useRef<HTMLDivElement>(null)

  /** On a phone the boxes stand one below the other. Whoever speaks comes into view. */
  const show = (what?: Element | null) => what?.scrollIntoView({ block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' })
  const tell = async (three: Three) => {
    const mine = ++run.current
    setTold(null)
    for (const [i, face] of three.entries()) {
      setNow(i)
      show(row.current?.children[i])
      const whole = await play(clip(`${LINES[i]!.id}-${face}`)).catch(() => true)
      if (mine !== run.current) return
      if (!whole) return setNow(null)
    }
    setNow(null)
    setTold(storyOf(three))
    setHeard((h) => new Set(h).add(three.join()))
    requestAnimationFrame(() => show(end.current))
  }
  const set = (i: number, face: Face) => {
    run.current++
    stop()
    setTold(null)
    const three = faces.with(i, face) as Three
    setFaces(three)
    setNow(i)
    void play(clip(`${LINES[i]!.id}-${face}`)).catch(() => {}).then(() => setNow((n) => (n === i ? null : n)))
  }
  const anyhow = () => {
    let three = faces
    while (three.join() === faces.join()) three = faces.map(() => FACES[Math.floor(Math.random() * FACES.length)]!) as Three
    setFaces(three)
    void tell(three)
  }

  return (
    <section className="ways" aria-labelledby="ways">
      <div className="ways-top">
        <h2 id="ways">Same words, another story</h2>
        <p className="lead">Three people say three lines. You pick how each one is said, and that changes what happened.</p>
      </div>
      <ol className="ways-row" ref={row}>
        {LINES.map((l, i) => {
          const face = faces[i]!
          const who = standing(l.voice, face)
          return (
            <li key={l.id} data-ink={INKS[i]} data-face={face} className={now === i ? 'now' : ''}>
              <div className="ways-box">
                <Rays />
                <div key={face} className="reprint" aria-hidden="true"><Rays /></div>
                <span className="figure"><Sun /><Shout playing={now === i ? playing : null} /><Performer printed drawing={who.drawing} mouth={who.mouth} marks={who.marks ?? 0} face={face} playing={now === i ? playing : null} /></span>
              </div>
              <div className={`acts print as-${face}`}><SpokenLine line={l.line} lang="hi-IN" playing={null} /><p className="second">{l.english}</p></div>
              <div className="ways-faces" role="group" aria-label={`How ${STANDS[l.voice].name === 'Nani' ? 'Nani' : STANDS[l.voice].name.toLowerCase()} says it`}>
                {FACES.map((f) => <button key={f} type="button" aria-pressed={f === face} aria-label={en.faces[f]} title={en.faces[f]} onClick={() => set(i, f)}><FaceIcon face={f} /></button>)}
              </div>
            </li>
          )
        })}
      </ol>
      <div className="ways-foot" ref={end}>
        <div className="row">
          <button type="button" className="button big" onClick={() => void tell(faces)}><Icon name="play" /> Tell it</button>
          <button type="button" className="quiet" onClick={anyhow}><Icon name="again" /> Surprise me</button>
        </div>
        <div className="ways-told" aria-live="polite">
          {told ? <p className="ways-story">{told}</p> : <p className="lead">{now === null ? 'Pick a face under each box, then press Tell it.' : ' '}</p>}
          {heard.size > 0 && <p className="ways-count">{heard.size} told so far, of {WAYS}</p>}
        </div>
      </div>
      <p className="ways-who">Every voice on this page is made by Sarvam's latest TTS model, from a line of text and a feeling. <a href="/results">How we checked them</a></p>
    </section>
  )
}
