import { useRef, useState } from 'react'
import { KINGS } from '../../shared/poses.ts'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { MANGO, MANGO_AS } from '../../shared/voices.ts'
import { beatsIn, clip } from '../clips.ts'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

/** One question in eleven languages, on the dial of an old radio. */
export function Dial() {
  const [at, setAt] = useState(0)
  const [heard, setHeard] = useState(false)
  const { playing, play } = usePlayer()
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const now = MANGO[at]!
  const hear = (i: number) => {
    setHeard(true)
    play(clip(MANGO[i]!.id)).catch(() => {})
  }
  const turn = (i: number) => {
    setAt(i)
    clearTimeout(wait.current)
    // The needle may pass three stations on its way. Only the one it stops at speaks.
    wait.current = setTimeout(() => hear(i), 260)
  }
  return (
    <section className="radio" aria-labelledby="radio">
      <div className="radio-words">
        <h2 id="radio">The king asks in eleven languages</h2>
        <p className="lead">Same king, same mango, same temper. Turn the dial.</p>
      </div>
      <div className="radio-king">
        <Shout playing={playing} />
        <Performer {...KINGS[MANGO_AS.face]} face={MANGO_AS.face} playing={playing} />
      </div>
      <div className="radio-line" aria-live="polite">
        <div key={now.id} className="acts ask-letters">
          <SpokenLine line={now.line} lang={now.lang} beats={beatsIn(now.id)} playing={playing} />
        </div>
        <button type="button" className="quiet" onClick={() => hear(at)}><Icon name={heard ? 'again' : 'play'} /> Hear it in {LANGUAGES[now.lang].english}</button>
      </div>
      <div className="dial" style={{ '--at': at / (MANGO.length - 1) } as React.CSSProperties}>
        <p className="dial-now ask-letters" aria-hidden="true">
          {[at - 1, at, at + 1].map((i) => {
            const m = MANGO[i]
            return <span key={i} lang={m && webLang(m.lang)}>{m && LANGUAGES[m.lang].own}</span>
          })}
        </p>
        <ol aria-hidden="true">
          {MANGO.map((m, i) => (
            <li key={m.id} className={i === at ? 'on' : ''} onClick={() => turn(i)}><span lang={webLang(m.lang)}>{LANGUAGES[m.lang].own}</span></li>
          ))}
        </ol>
        <i className="needle" aria-hidden="true" />
        <input type="range" min={0} max={MANGO.length - 1} step={1} value={at} aria-label="Language" aria-valuetext={LANGUAGES[now.lang].english} onChange={(e) => turn(Number(e.target.value))} />
      </div>
    </section>
  )
}
