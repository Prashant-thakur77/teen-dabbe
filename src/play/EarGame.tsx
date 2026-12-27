import { useCallback, useEffect, useRef, useState } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { deal, MEANS, playFile, ROUNDS, verdict } from '../../shared/play.ts'
import type { Face } from '../../shared/types.ts'
import { Label, type Ink } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { loadFile } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { FaceIcon, FacePicker, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { Stamp } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { standing } from './cast.ts'
import { SaveCard } from './SaveCard.tsx'

/** Faces open a moment after the voice starts, so a guess is always about something heard. */
const LISTEN_FIRST = 600
const INKS: Record<string, Ink> = { raja: 'king', billi: 'cat', dost: 'elephant' }

/** Ten short lines in ten languages. The language is told only after the guess. */
export function EarGame() {
  const [rounds, setRounds] = useState(() => deal())
  const [at, setAt] = useState(0)
  const [step, setStep] = useState<'ready' | 'guess' | 'answer' | 'end'>('ready')
  const [guesses, setGuesses] = useState<Face[]>([])
  const [open, setOpen] = useState(false)
  const [silent, setSilent] = useState(false)
  const { playing, play, stop } = usePlayer()
  const next = useRef<HTMLButtonElement>(null)
  const tapped = useRef(0)
  const { line, face } = rounds[at]!
  const guess = guesses[at] ?? null
  const told = step === 'answer' ? face : null
  const right = rounds.filter((r, i) => guesses[i] === r.face).length
  const over = step === 'end'
  const figure = standing(over ? 'raja' : line.voice, over ? 'laugh' : told)
  const lang = LANGUAGES[line.lang]
  const sound = (i: number) => loadFile(playFile(rounds[i]!.line.files[rounds[i]!.face]!))

  // The next line is on its way while this one is being guessed.
  useEffect(() => { if (step !== 'ready' && at + 1 < ROUNDS) void sound(at + 1).catch(() => {}) }, [at, step])

  const listen = async (i = at) => {
    const mine = ++tapped.current
    setStep('guess')
    setSilent(false)
    const came = sound(i)
    came.then(() => setTimeout(() => mine === tapped.current && setOpen(true), LISTEN_FIRST), () => {
      if (mine !== tapped.current) return
      setSilent(true)
      setOpen(true)
    })
    await play(came).catch(() => {})
  }
  const pick = useCallback((f: Face) => {
    setGuesses((g) => [...g.slice(0, at), f])
    setStep('answer')
    play(sound(at)).catch(() => {})
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }))
  }, [at, play, rounds])
  const go = () => {
    stop()
    setOpen(false)
    if (at + 1 === ROUNDS) return setStep('end')
    setAt(at + 1)
    void listen(at + 1)
  }
  const again = () => {
    stop()
    setRounds(deal())
    setGuesses([])
    setAt(0)
    setOpen(false)
    setStep('ready')
  }

  return (
    <section className="ears" aria-labelledby="ears">
      <Label
        ink={INKS[line.voice]!}
        face={over ? 'laugh' : told}
        step={step}
        figure={
          <button type="button" className={`figure tap${step === 'ready' ? ' waiting' : ''}`} disabled={over} onClick={() => void (step === 'answer' ? play(sound(at)).catch(() => {}) : listen())}>
            <span className="unseen">Hear the line. </span>
            <Shout playing={playing} />
            <Performer printed key={over ? 'end' : at} drawing={figure.drawing} mouth={figure.mouth} face={over ? 'laugh' : told} playing={playing} drawIn />
            <Stamp face={told} />
          </button>
        }
        band={
          <>
            <p className="who"><b>{step === 'ready' ? 'TEN LINES' : over ? `${right} OF ${ROUNDS}` : `LINE ${at + 1}`}</b> <b>{step === 'ready' ? 'TEN LANGUAGES' : ''}</b></p>
            <ol className="tens" aria-label={`${right} right so far`}>
              {rounds.map((r, i) => {
                const known = i < at || told || over ? guesses[i] : undefined
                return (
                  <li key={i} className={`${i === at && !over ? 'on' : ''}${known ? (known === r.face ? ' hit' : ' miss') : ''}`}>
                    {known ? <><FaceIcon face={r.face} /><Icon name={known === r.face ? 'yes' : 'no'} /><span className="unseen">{LANGUAGES[r.line.lang].english}, {known === r.face ? 'right' : 'wrong'}</span></> : i + 1}
                  </li>
                )
              })}
            </ol>
          </>
        }
      >
        <h1 id="ears">Do you need the words?</h1>
        <div className="panel" aria-live="polite">
          {step === 'ready' && (
            <>
              <div className="slip"><p className="lead">You will hear ten short lines, each in another Indian language. Guess the feeling. The language comes after.</p></div>
              <div className="row">
                <button type="button" className="button big" onClick={() => void listen()}>Hear the first <Icon name="play" /></button>
                <a className="second-way" href="#act">Two of you? Act it out</a>
              </div>
            </>
          )}
          {step === 'guess' && (
            <>
              <h2>How is it said?</h2>
              <FacePicker label="How is it said?" locked={!open} onPick={pick} />
              {silent ? <p className="hint on-slip">This line did not load. Guess, or hear it again.</p> : null}
              <button type="button" className="quiet" onClick={() => void listen()}><Icon name="again" /> Hear it again</button>
            </>
          )}
          {step === 'answer' && (
            <>
              <h2>{guess === face ? `Yes, ${faceWord(face)}.` : `It was ${faceWord(face)}. You heard ${faceWord(guess!)}.`} <span>And it was {lang.english}.</span></h2>
              <blockquote className={`acts ask-letters as-${face}`}>
                <SpokenLine line={line.line} lang={line.lang} playing={playing} />
                {line.lang !== 'en-IN' && <p className="second">{MEANS[line.n]}</p>}
              </blockquote>
              <div className="row">
                <button ref={next} type="button" className="button" onClick={go}>{at + 1 === ROUNDS ? 'How did I do?' : 'Next line'} <Icon name="next" /></button>
                <button type="button" className="quiet" onClick={() => void play(sound(at)).catch(() => {})}><Icon name="again" /> Hear it again</button>
              </div>
            </>
          )}
          {over && (
            <>
              <h2>{right} of {ROUNDS}.</h2>
              <p className="lead">{verdict(right)}</p>
              <ul className="heard-in">
                {rounds.map((r, i) => <li key={i} className={guesses[i] === r.face ? 'hit' : 'miss'}><Icon name={guesses[i] === r.face ? 'yes' : 'no'} /> <span lang={webLang(r.line.lang)} className="ask-letters">{LANGUAGES[r.line.lang].own}</span></li>)}
              </ul>
              <div className="row">
                <SaveCard rounds={rounds} guesses={guesses} />
                <button type="button" className="quiet" onClick={again}><Icon name="again" /> Ten new lines</button>
              </div>
            </>
          )}
        </div>
      </Label>
    </section>
  )
}
