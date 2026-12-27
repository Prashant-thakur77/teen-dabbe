import { useEffect, useRef, useState } from 'react'
import { FACES, type Face } from '../../shared/types.ts'
import { BOARD, STANDS } from '../../shared/voices.ts'
import { shuffled } from '../../shared/play.ts'
import { clip } from '../clips.ts'
import { loadClip, record, type Loaded, type Recorder } from '../sound.ts'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { FaceIcon, FacePicker, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'
import { standing } from './cast.ts'

type Step = 'start' | 'secret' | 'taping' | 'taped' | 'guess' | 'answer'
type Turn = { face: Face; line: (typeof BOARD)[number] }

/** How the actor is told to say it. */
const HOW: Record<Face, string> = { angry: 'angrily', sad: 'sadly', laugh: 'laughing', whisper: 'in a whisper' }
const SHH = standing('billi', 'whisper')
const EARS = standing('dost', null)

/** Every feeling and every line comes once before one comes twice. */
function* turns(): Generator<Turn, never> {
  for (;;) {
    const lines = shuffled(BOARD)
    for (const [i, face] of shuffled(FACES).entries()) yield { face, line: lines[i]! }
  }
}

/** One phone, two people. One acts a line in a secret feeling, the other guesses. What they say stays in the page's memory until the next turn. */
export function ActItOut() {
  const [pack] = useState(turns)
  const [turn, setTurn] = useState<Turn>(() => pack.next().value)
  const [step, setStep] = useState<Step>('start')
  const [first, setFirst] = useState(true)
  const [tape, setTape] = useState<Loaded | null>(null)
  const [wrong, setWrong] = useState('')
  const [guess, setGuess] = useState<Face | null>(null)
  const [score, setScore] = useState({ right: 0, of: 0 })
  const [mine, setMine] = useState(false)
  const recorder = useRef<Recorder | null>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const { playing, play, stop } = usePlayer()
  const { face, line } = turn
  const me = first ? 'one' : 'two'
  const other = first ? 'two' : 'one'

  useEffect(() => () => recorder.current?.stop(), [])
  useEffect(() => { if (step !== 'start') head.current?.focus({ preventScroll: true }) }, [step])
  useEffect(() => {
    if (step !== 'taping') return
    let id = 0
    const beat = () => {
      ring.current?.style.setProperty('--loud', String(recorder.current?.level() ?? 0))
      id = requestAnimationFrame(beat)
    }
    beat()
    return () => cancelAnimationFrame(id)
  }, [step])

  const tapeIt = async () => {
    stop()
    setWrong('')
    try {
      const now = (recorder.current = await record())
      setStep('taping')
      const got = await now.result
      recorder.current = null
      setTape(got && (await loadClip(got.clip)))
      if (!got) setWrong('That was too short to hear. Tap, say the line, and tap again when you are done.')
      setStep(got ? 'taped' : 'secret')
    } catch {
      setWrong('The microphone is off for this page. Say it out loud instead, facing away.')
      setStep('secret')
    }
  }
  const pass = () => {
    stop()
    setStep('guess')
  }
  const pick = (f: Face) => {
    stop()
    setMine(false)
    setGuess(f)
    setScore((s) => ({ right: s.right + (f === face ? 1 : 0), of: s.of + 1 }))
    setStep('answer')
  }
  const swap = () => {
    stop()
    // The recording is let go here. Nothing else holds it.
    setTape(null)
    setGuess(null)
    setTurn(pack.next().value)
    setFirst(!first)
    setStep('start')
  }
  const theirs = () => {
    setMine(true)
    play(clip(`${line.id}-${face}`)).catch(() => {})
  }
  const shown = standing(line.voice, step === 'answer' ? face : null)
  const name = STANDS[line.voice].name

  return (
    <section className={`act${step === 'start' ? '' : ' going'}`} id="act" aria-labelledby="act-title" data-face={step === 'answer' ? face : undefined}>
      <div className="act-words">
        <h2 id="act-title">Act it out</h2>
        <p className="lead">One phone, two people. One acts a line in a secret feeling. The other has to hear which.</p>
        {score.of > 0 && <p className="act-score" role="status"><b>{score.right} of {score.of}</b> understood so far.</p>}
        <p className="act-keeps">Your voice stays on this phone. It is not sent and not saved, and it is gone when the next turn starts.</p>
      </div>
      <div className="act-card">
        {step === 'start' && (
          <>
            <span className="act-who"><Performer printed drawing={SHH.drawing} mouth={SHH.mouth} face="whisper" playing={null} drawIn /></span>
            <h3>Player {me}, take the phone.</h3>
            <p>Player {other}, look away. The next screen has a secret on it.</p>
            <button type="button" className="button big" onClick={() => setStep('secret')}>I am alone with it</button>
          </>
        )}
        {(step === 'secret' || step === 'taping') && (
          <>
            <h3 ref={head} tabIndex={-1}>Say this <em>{HOW[face]}</em>.</h3>
            <div className="act-secret">
              <FaceIcon face={face} />
              <p className="act-line"><span>{line.english}</span> <span lang="hi" className="print">{line.line}</span></p>
            </div>
            {step === 'secret' ? (
              <>
                <p className="hint">In any language you like. Only the voice counts, so no giving it away.</p>
                {wrong && <p className="hint" role="alert">{wrong}</p>}
                <div className="row">
                  <button type="button" className="button big" onClick={() => void tapeIt()}><Icon name="mic" /> Record it</button>
                  <button type="button" className="quiet" onClick={() => { setTape(null); setWrong(''); setStep('guess') }}>I said it out loud</button>
                </div>
              </>
            ) : (
              <button type="button" className="button big taping" onClick={() => recorder.current?.stop()}><span ref={ring} className="ring" aria-hidden="true" /><Icon name="stop" /> Listening. Tap when done</button>
            )}
          </>
        )}
        {step === 'taped' && (
          <>
            <span className="act-who"><Performer printed drawing={EARS.drawing} mouth={EARS.mouth} face={null} playing={null} drawIn /></span>
            <h3 ref={head} tabIndex={-1}>Good. Now hand it over.</h3>
            <p>Player {other} hears it and picks a face.</p>
            <div className="row">
              <button type="button" className="button big" onClick={pass}>Player {other} has it <Icon name="next" /></button>
              <button type="button" className="quiet" onClick={() => void play(tape!)}><Icon name="play" /> Check it</button>
              <button type="button" className="quiet" onClick={() => { stop(); setStep('secret') }}><Icon name="again" /> Do it again</button>
            </div>
          </>
        )}
        {step === 'guess' && (
          <>
            <h3 ref={head} tabIndex={-1}>Player {other}, which feeling was it?</h3>
            {tape && <button type="button" className="button" onClick={() => void play(tape)}><Icon name="play" /> Hear player {me}</button>}
            <FacePicker label="Which feeling was it?" keys={false} onPick={pick} />
          </>
        )}
        {step === 'answer' && (
          <>
            <h3 ref={head} tabIndex={-1}>{guess === face ? `Yes. It was ${faceWord(face)}.` : `It was ${faceWord(face)}. You heard ${faceWord(guess!)}.`}</h3>
            <div className="act-beside">
              <span className="figure"><Shout playing={mine ? playing : null} /><Performer printed drawing={shown.drawing} mouth={shown.mouth} marks={shown.marks ?? 0} face={face} playing={mine ? playing : null} drawIn /></span>
              <div className="act-both">
                <p>{name} has the same line and the same feeling.</p>
                <button type="button" className="quiet" onClick={theirs}><Icon name="play" /> Hear {name === 'Nani' ? 'Nani' : name.toLowerCase()}</button>
                {tape && <button type="button" className="quiet" onClick={() => { setMine(false); void play(tape) }}><Icon name="play" /> Hear player {me}</button>}
              </div>
            </div>
            <button type="button" className="button big" onClick={swap}>Swap <Icon name="again" /></button>
          </>
        )}
      </div>
    </section>
  )
}
