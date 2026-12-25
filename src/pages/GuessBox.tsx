import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Face, HiddenBox } from '../../shared/types.ts'
import { loadClip } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { ApiFail } from '../api.ts'
import { fill, sayFail, useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

const LISTEN_FIRST = 700

type Props = {
  box: HiddenBox
  /** Whose face is hidden here. */
  whose: 'her' | 'his'
  onGuess(face: Face): Promise<void>
  onNext(): void
  next: string
}

/** One hidden box: touch it, hear it, guess the face, then see it perform. */
export function GuessBox({ box, whose, onGuess, onNext, next }: Props) {
  const t = useText()
  const { playing, play } = usePlayer()
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState(false)
  const [heard, setHeard] = useState(false)
  const [sending, setSending] = useState(false)
  const [say, setSay] = useState('')
  /** The clip that says the line on the page. Her own language can play too, and that is another line. */
  const [other, setOther] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const sound = useMemo(() => (box.clip ? loadClip(box.clip) : null), [box.clip])
  const guess = box.guess ?? null
  const meant = guess && box.truth ? box.truth.meant : null
  const canGuess = box.plays === 'performed'

  useEffect(() => () => clearTimeout(timer.current), [])

  const listen = () => {
    if (!sound) return
    setStarted(true)
    setOther(false)
    timer.current = setTimeout(() => setOpen(true), LISTEN_FIRST)
    void play(sound).then((whole) => whole && setHeard(true), () => setOpen(true))
  }

  const pick = useCallback(async (face: Face) => {
    setSending(true)
    setSay('')
    try {
      await onGuess(face)
      setOther(false)
      if (sound) void play(sound).catch(() => {})
    } catch (e) {
      setSay(sayFail(e instanceof ApiFail ? e : { code: 'server', message: t.broke }, t))
    } finally {
      setSending(false)
    }
  }, [onGuess, play, sound, t])

  const note = box.label === 'translated' ? t.translated : box.label === 'her-words' ? t.herWords : box.label === 'own-voice' ? t.ownVoice : ''
  const ask = whose === 'her' ? 'which' : 'whichHis'

  return (
    <section className="bench" aria-labelledby="step">
      <div className="bench-paper">
        <button type="button" className={`paper tap${started || !sound ? '' : ' waiting'}`} disabled={!sound} onClick={listen}>
          <span className="unseen">{fill(t.box, { n: box.n })}. </span>
          <Performer drawing={box.drawing} {...(box.mouth ? { mouth: box.mouth } : {})} face={meant} playing={playing} drawIn />
          {sound && !started && !guess && <span className="tap-him">{t.tap}</span>}
        </button>
      </div>
      <div className="bench-panel" aria-live="polite">
        {!sound ? (
          <Ask of="silent" />
        ) : !canGuess ? (
          <>
            <h1 id="step">{fill(t.box, { n: box.n })}</h1>
            <p>{note}</p>
            {box.caption && (
              <blockquote className="line">
                <p lang={webLang(box.caption.lang)}>{box.caption.line}</p>
                {box.caption.translated && <p className="second">{t.translated}</p>}
              </blockquote>
            )}
          </>
        ) : guess && meant ? (
          <>
            <h1 id="step">
              {guess.right
                ? fill(whose === 'her' ? t.yes : t.yesHis, { face: t.faces[meant] })
                : fill(whose === 'her' ? t.no : t.noHis, { face: t.faces[meant], heard: t.faces[guess.face] })}
            </h1>
            {box.truth && <blockquote className="line"><SpokenLine line={box.truth.line} beats={box.truth.beats} playing={other ? null : playing} />{note && <p className="second">{note}</p>}</blockquote>}
            <div className="row">
              <button type="button" className="quiet" onClick={listen}><Icon name="again" /> {t.again}</button>
              {box.original && <button type="button" className="quiet" onClick={() => { setOther(true); void play(loadClip(box.original!)) }}><Icon name="play" /> {t.hearHers}</button>}
            </div>
          </>
        ) : (
          <>
            <Ask of={ask} first={heard ? ask : started ? null : 'tap'} />
            <FacePicker label={t[ask]} locked={!open || sending} onPick={(f) => void pick(f)} />
            {started && <button type="button" className="quiet" onClick={listen}><Icon name="again" /> {t.again}</button>}
            {say && <p role="alert" className="alert">{say}</p>}
            {note && <p className="hint">{note} {t.aiVoice}</p>}
          </>
        )}
        {(guess || !canGuess) && <button type="button" className="button" onClick={onNext}>{next} <Icon name="next" /></button>}
      </div>
    </section>
  )
}
