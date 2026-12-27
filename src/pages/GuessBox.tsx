import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Face, HiddenBox, Lang } from '../../shared/types.ts'
import { loadClip } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { useBody } from '../stage/useBody.ts'
import { ApiFail } from '../api.ts'
import { TwoFaces } from '../comic/Strip.tsx'
import { fill, sayFail, useLang, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Ask } from '../ui/Ask.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { asSaid, Burst, Mood, Stamp } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

const LISTEN_FIRST = 700

type Props = {
  box: HiddenBox
  onGuess(face: Face): Promise<void>
  onNext(): void
  next: string
  /** Somebody with the same link has already guessed this box, on another phone. */
  elsewhere?: boolean
  /** The language of the one who made the box, for the second word under each face on an English page. */
  family?: Lang
}

/** One hidden box: touch it, hear it, guess the face, then see it perform. */
export function GuessBox({ box, onGuess, onNext, next, elsewhere = false, family }: Props) {
  const t = useText()
  const page = useLang()
  const { playing, play } = usePlayer()
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState(false)
  const [heard, setHeard] = useState(false)
  const [sending, setSending] = useState(false)
  const [say, setSay] = useState('')
  /** The clip that says the line on the page. The first language can play too, and that is another line. */
  const [other, setOther] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const sound = useMemo(() => (box.clip ? loadClip(box.clip) : null), [box.clip])
  const guess = box.guess ?? null
  const meant = guess && box.truth ? box.truth.meant : null
  const body = useBody(box.drawing, box.mouth, meant)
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

  const plainer = box.plainer ? t.plainToday : ''
  const note = box.label === 'translated' ? t.translated : box.label === 'her-words' ? t.ownWords : box.label === 'own-voice' ? t.ownVoice : ''

  return (
    <section className={`bench guess${open ? '' : ' not-yet'}`} aria-labelledby="step">
      <Mood face={meant} mouth={box.mouth} />
      <div className="bench-paper">
        <button type="button" className={`paper tap${started || !sound ? '' : ' waiting'}`} disabled={!sound} onClick={listen}>
          <span className="unseen">{fill(t.box, { n: box.n })}. </span>
          <Burst face={meant} mouth={box.mouth} />
          <Performer {...body} face={meant} playing={playing} drawIn />
          <Stamp face={meant} />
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
                {(box.caption.translated || box.caption.lang !== page) && <p className="second">{box.caption.translated ? t.translated : t.ownWords}</p>}
              </blockquote>
            )}
          </>
        ) : guess && meant ? (
          <>
            {elsewhere ? <><Ask of="guessedBefore" /><TwoFaces box={box} /></> : <h1 id="step">
              {guess.right
                ? fill(t.yes, { face: t.faces[meant] })
                : fill(t.no, { face: t.faces[meant], heard: t.faces[guess.face] })}
            </h1>}
            {box.truth && <blockquote className={asSaid(meant, box.truth.line)}><SpokenLine large line={box.truth.line} beats={box.truth.beats} playing={other ? null : playing} />{(note || plainer) && <p className="second">{note} {plainer}</p>}</blockquote>}
            <button type="button" className="button go" onClick={onNext}>{next} <Icon name="next" /></button>
            <div className="row">
              <button type="button" className="quiet" onClick={listen}><Icon name="again" /> {t.again}</button>
              {box.original && <button type="button" className="quiet" onClick={() => { setOther(true); void play(loadClip(box.original!)).catch(() => {}) }}><Icon name="play" /> {t.hearFirst}</button>}
            </div>
          </>
        ) : (
          <>
            <Ask of="which" first={heard ? 'which' : started ? null : 'tap'} />
            <FacePicker family={family} label={t.which} locked={!open || sending} onPick={(f) => void pick(f)} />
            {started && <button type="button" className="quiet" onClick={listen}><Icon name="again" /> {t.again}</button>}
            {say && <Alert>{say}</Alert>}
            {(note || plainer) && <p className="hint">{note} {plainer}</p>}
          </>
        )}
        {!canGuess && <button type="button" className="button go" onClick={onNext}>{next} <Icon name="next" /></button>}
      </div>
    </section>
  )
}
