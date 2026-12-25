import { useCallback, useEffect, useRef, useState } from 'react'
import { HOME, NEUTRAL } from '../../shared/lines.ts'
import { FACES, type Face } from '../../shared/types.ts'
import { clip, hasClip } from '../clips.ts'
import { Performer } from '../stage/Performer.tsx'
import { MOUTHS, STROKES, type Figure } from '../stage/samples.ts'
import { FacePicker, faceWord } from '../ui/faces.tsx'
import { Brand, Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

const drawingOf = (f: Figure) => DRAWINGS[f]
const DRAWINGS = { king: { strokes: STROKES.king }, cat: { strokes: STROKES.cat }, elephant: { strokes: STROKES.elephant } }
const BOXES = HOME.map((b) => ({ ...b, figure: b.figure as Figure }))
const NAME: Record<Figure, string> = { king: 'the king', cat: 'the cat', elephant: 'the elephant' }
/** Faces open a moment after the voice starts, so a guess is always about something heard. */
const LISTEN_FIRST = 700

export function Home() {
  return (
    <div className="page">
      <header className="top"><Brand /></header>
      <main>
        <GuessFirst />
        <SameWords />
      </main>
      <Foot />
    </div>
  )
}

function GuessFirst() {
  const [at, setAt] = useState(0)
  const [step, setStep] = useState<'ready' | 'guess' | 'answer' | 'end'>('ready')
  const [guesses, setGuesses] = useState<Face[]>([])
  const [open, setOpen] = useState(false)
  const [heardOnce, setHeardOnce] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const { playing, play } = usePlayer()
  const next = useRef<HTMLButtonElement>(null)
  const box = BOXES[at]!
  const guess = guesses[at] ?? null
  const right = BOXES.filter((b, i) => guesses[i] === b.face).length

  useEffect(() => {
    for (const b of BOXES) clip(b.id).catch(() => {})
  }, [])

  const listen = useCallback(async () => {
    setQuiet(false)
    if (step === 'ready') setStep('guess')
    const unlock = setTimeout(() => setOpen(true), LISTEN_FIRST)
    try {
      if (await play(clip(box.id))) setHeardOnce(true)
    } catch {
      clearTimeout(unlock)
      setQuiet(true)
      setOpen(true)
    }
  }, [box.id, play, step])

  const pick = useCallback(
    (face: Face) => {
      setGuesses((g) => [...g.slice(0, at), face])
      setStep('answer')
      play(clip(box.id)).catch(() => {})
      requestAnimationFrame(() => next.current?.focus({ preventScroll: true }))
    },
    [at, box.id, play],
  )

  const go = () => {
    if (at === BOXES.length - 1) return setStep('end')
    setAt(at + 1)
    setStep('ready')
    setOpen(false)
  }

  return (
    <section className="show" aria-labelledby="hero">
      <div className="show-head">
        <h1 id="hero">Mithi is five and cannot write yet. Her drawing tells her story out loud.</h1>
      </div>

      <div className="show-paper">
        <button type="button" className={`paper tap${step === 'ready' ? ' waiting' : ''}`} onClick={() => void listen()}>
          <span className="unseen">Play {NAME[box.figure]}'s line. </span>
          <Performer key={box.id} drawing={drawingOf(box.figure)} mouth={MOUTHS[box.figure]} face={step === 'guess' || step === 'ready' ? null : box.face} playing={playing} drawIn />
          {step === 'ready' && (
            <span className="tap-him">
              Tap {NAME[box.figure]} <span lang="hi">छुओ</span>
            </span>
          )}
        </button>
      </div>

      <div className="show-panel" aria-live="polite">
        {step === 'ready' && (
          <>
            <p className="big">
              {at === 0
                ? 'She drew three boxes, said what happens in each, and picked a feeling. Tap the king and listen. Is he angry, sad, laughing or whispering?'
                : box.figure === 'cat' ? 'Box two. The cat knows something. How does she say it?' : 'Box three. The king again. How does he say it this time?'}
            </p>
            <FacePicker label="The four feelings" locked onPick={pick} />
            {at === 0 && <a className="quiet" href="/make">Make one with your child</a>}
          </>
        )}
        {step === 'guess' && (
          <>
            <h2>Which face did she pick?</h2>
            <FacePicker label="Which face did she pick?" locked={!open} onPick={pick} />
            <button type="button" className="quiet" onClick={() => void listen()}><Icon name="again" /> Hear it again</button>
            {at === 0 && !quiet && <p className="hint">Mithi picked the feeling. An AI voice from Sarvam says the line.</p>}
            {quiet ? <p className="hint">This clip did not load. Take a guess, or go on.</p> : heardOnce && at === 0 && <p className="hint">Heard nothing? Turn the sound up.</p>}
          </>
        )}
        {step === 'answer' && (
          <>
            <h2>{guess === box.face ? `Yes. She picked ${faceWord(box.face)}.` : `She picked ${faceWord(box.face)}. You heard ${faceWord(guess!)}.`}</h2>
            <blockquote className="line">
              <p lang="hi">{box.line}</p>
              <p className="second">{box.english}</p>
            </blockquote>
            <div className="row">
              <button ref={next} type="button" className="button" onClick={go}>{at === BOXES.length - 1 ? 'How did I do?' : 'Next box'} <Icon name="next" /></button>
              <button type="button" className="quiet" onClick={() => void play(clip(box.id)).catch(() => {})}><Icon name="again" /> Hear it again</button>
            </div>
          </>
        )}
        {step === 'end' && (
          <>
            <h2>You heard {right} of 3.</h2>
            <p className="big">Nobody told you the feeling. You heard it in the voice. Now her grandfather draws box four, and she has to guess his.</p>
            <div className="row">
              <a className="button" href="/make">Make yours <Icon name="next" /></a>
              <button type="button" className="quiet" onClick={() => { setAt(0); setGuesses([]); setStep('ready'); setOpen(false) }}><Icon name="again" /> Guess again</button>
            </div>
          </>
        )}
      </div>

      <ol className="tiles" aria-label="Her three boxes, and one for her grandfather">
        {BOXES.map((b, i) => (
          <li key={b.id} className={i === at && step !== 'end' ? 'on' : i < at || step === 'end' ? 'done' : ''}>
            <span className="tile">
              {i < at || i === at || step === 'end' ? <Performer tiny drawing={drawingOf(b.figure)} mouth={MOUTHS[b.figure]} face={null} playing={null} /> : <b>{i + 1}</b>}
            </span>
          </li>
        ))}
        <li className="his"><span className="tile"><b>4</b></span><span>Her grandfather draws the ending</span></li>
      </ol>
    </section>
  )
}

function SameWords() {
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
    <section className="same" aria-labelledby="same">
      <div className="same-words">
        <h2 id="same">Same three words. Four faces.</h2>
        <blockquote className="line">
          <p lang="hi">{line.line}</p>
          <p className="second">{line.english}</p>
        </blockquote>
        <p>Only the voice changes. Tap a face and hear him say it.</p>
        <FacePicker label="Say it with this face" only={faces} chosen={now} keys={false} onPick={say} />
        {hasClip('n1-plain') && (
          <button type="button" className="quiet" aria-pressed={face === 'plain'} onClick={() => say('plain')}><Icon name="play" /> Now the plain voice, with no feeling</button>
        )}
      </div>
      <div className="paper">
        <Performer drawing={DRAWINGS.king} mouth={MOUTHS.king} face={now} playing={playing} />
      </div>
    </section>
  )
}
