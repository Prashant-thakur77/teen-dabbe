import { useCallback, useEffect, useRef, useState } from 'react'
import { HOME, HOME_FOUR, NEUTRAL } from '../../shared/lines.ts'
import { FACES, type Face } from '../../shared/types.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Performer } from '../stage/Performer.tsx'
import { DRAWINGS, MOUTHS, type Figure } from '../../shared/drawings.ts'
import { FacePicker, faceWord } from '../ui/faces.tsx'
import { FIRST_ASK, HERO } from './First.tsx'
import { Brand, Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { Mood, Stamp } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

const BOXES = [...HOME, HOME_FOUR]
const NAME: Record<Figure, string> = { king: 'the king', cat: 'the cat', elephant: 'the elephant' }
/** Faces open a moment after the voice starts, so a guess is always about something heard. */
const LISTEN_FIRST = 700
/** Her three boxes come first. The fourth is her grandfather's. */
const HERS = HOME.length
const HAS_HIS = hasClip(HOME_FOUR.id)
/** On a slow phone the king is already on the page when this script comes. He is not drawn a second time. */
const still = document.getElementById('first')
const WAS_THERE = !!still && Number(getComputedStyle(still).opacity) > 0

/** Whoever came from the page with the three steps gets a way back to the second one. */
const FROM_TRY = new URLSearchParams(location.search).has('try')
const BackToSteps = () => FROM_TRY && <a className="quiet" href="/try#step-2">Go on with step 2</a>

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
  const [step, setStep] = useState<'ready' | 'guess' | 'answer' | 'end' | 'last'>('ready')
  const [guesses, setGuesses] = useState<Face[]>([])
  const [open, setOpen] = useState(false)
  const [heardOnce, setHeardOnce] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [inTamil, setInTamil] = useState(false)
  const { playing, play, stop } = usePlayer()
  const next = useRef<HTMLButtonElement>(null)
  const box = BOXES[at]!
  const guess = guesses[at] ?? null
  /** Known to the guesser by now. */
  const told = step === 'answer' ? box.face : null
  const right = BOXES.filter((b, i) => i < HERS && guesses[i] === b.face).length
  const his = at === HERS
  const who = his ? 'he' : 'she'
  const Who = his ? 'He' : 'She'

  useEffect(() => {
    for (const id of [...BOXES.map((b) => b.id), 'h4-ta']) clip(id).catch(() => {})
  }, [])

  const listen = useCallback(async () => {
    setQuiet(false)
    setInTamil(false)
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

  const openBox = (n: number) => {
    // The last box may still be talking.
    stop()
    setAt(n)
    setStep('ready')
    setOpen(false)
  }
  const go = () => (at === HERS - 1 ? setStep('end') : his ? setStep('last') : openBox(at + 1))

  return (
    <section className="show" aria-labelledby="hero">
      <Mood face={told} />
      <div className="show-head">
        <h1 id="hero">{HERO}</h1>
      </div>

      <div className="show-paper">
        <button type="button" className={`paper tap${step === 'ready' ? ' waiting' : ''}`} onClick={() => void listen()}>
          <span className="unseen">Play {NAME[box.figure]}'s line. </span>
          <Performer key={box.id} drawing={box.drawing} mouth={MOUTHS[box.figure]} face={step === 'guess' || step === 'ready' ? null : box.face} playing={playing} drawIn={at > 0 || !WAS_THERE} />
          <Stamp face={told} />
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
                ? FIRST_ASK
                : his ? 'Then her grandfather drew this. He spoke Tamil, and she hears it in Hindi. Which face did he pick?'
                : box.figure === 'cat' ? 'Box two. The cat knows something. How does she say it?' : 'Box three. The king again. How does he say it this time?'}
            </p>
            <FacePicker label="The four feelings" locked onPick={pick} />
            {at === 0 && <a className="quiet" href="/make">Make one with your child</a>}
          </>
        )}
        {step === 'guess' && (
          <>
            <h2>Which face did {who} pick?</h2>
            <FacePicker label={`Which face did ${who} pick?`} locked={!open} onPick={pick} />
            <button type="button" className="quiet" onClick={() => void listen()}><Icon name="again" /> Hear it again</button>
            {at === 0 && !quiet && <p className="hint">Mithi picked the feeling. An AI voice from Sarvam says the line.</p>}
            {quiet ? <p className="hint">This clip did not load. Take a guess, or go on.</p> : heardOnce && at === 0 && <p className="hint">Heard nothing? Turn the sound up.</p>}
          </>
        )}
        {step === 'answer' && (
          <>
            <h2>{guess === box.face ? `Yes. ${Who} picked ${faceWord(box.face)}.` : `${Who} picked ${faceWord(box.face)}. You heard ${faceWord(guess!)}.`}</h2>
            <blockquote className="line">
              <SpokenLine line={box.line} lang="hi-IN" beats={beatsIn(box.id)} playing={inTamil ? null : playing} />
              {his && <SpokenLine line={HOME_FOUR.tamil} lang="ta-IN" beats={beatsIn('h4-ta')} playing={inTamil ? playing : null} />}
              <p className="second">{box.english}</p>
            </blockquote>
            <div className="row">
              <button ref={next} type="button" className="button" onClick={go}>{at === HERS - 1 ? 'How did I do?' : his ? 'My turn' : 'Next box'} <Icon name="next" /></button>
              <button type="button" className="quiet" onClick={() => { setInTamil(false); play(clip(box.id)).catch(() => {}) }}><Icon name="again" /> {his ? 'In her Hindi' : 'Hear it again'}</button>
              {his && <button type="button" className="quiet" onClick={() => { setInTamil(true); play(clip('h4-ta')).catch(() => {}) }}><Icon name="play" /> In his Tamil</button>}
            </div>
          </>
        )}
        {step === 'end' && (
          <>
            <h2>You heard {right} of 3.</h2>
            <p className="big">Nobody told you the feeling. You heard it in the voice. Her grandfather guessed too, in Tamil. Then he drew box four.</p>
            <div className="row">
              {HAS_HIS && <button type="button" className="button" onClick={() => openBox(HERS)}>Open his box <Icon name="next" /></button>}
              <a className={HAS_HIS ? 'quiet' : 'button'} href="/make">Make yours</a>
              <BackToSteps />
            </div>
          </>
        )}
        {step === 'last' && (
          <>
            <h2>Now a real one.</h2>
            <p className="big">Sit with a child. Three boxes, one line each, one feeling each. Then send the link to someone who loves them.</p>
            <div className="row">
              <a className="button" href="/make">Make yours <Icon name="next" /></a>
              <button type="button" className="quiet" onClick={() => { setGuesses([]); openBox(0) }}><Icon name="again" /> Start again</button>
              <BackToSteps />
            </div>
          </>
        )}
      </div>

      <ol className="tiles" aria-label="Her three boxes, and one for her grandfather">
        {BOXES.slice(0, HERS).map((b, i) => (
          <li key={b.id} className={i === at && step !== 'end' ? 'on' : i < at || step === 'end' ? 'done' : ''}>
            <span className="tile">
              {i <= at || step === 'end' ? <Performer tiny drawing={b.drawing} mouth={MOUTHS[b.figure]} face={null} playing={null} /> : <b>{i + 1}</b>}
            </span>
          </li>
        ))}
        <li className={`his${his ? ' on' : ''}`}>
          <span className="tile">{his ? <Performer tiny drawing={HOME_FOUR.drawing} mouth={MOUTHS.elephant} face={null} playing={null} /> : <b>4</b>}</span>
          <span>{his ? 'His box' : 'Her grandfather draws the ending'}</span>
        </li>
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
          <SpokenLine line={line.line} lang="hi-IN" beats={face ? beatsIn(`n1-${face}`) : undefined} playing={playing} />
          <p className="second">{line.english}</p>
        </blockquote>
        <p>Only the voice changes. Tap a face and hear him say it.</p>
        <FacePicker label="Say it with this face" only={faces} chosen={now} keys={false} onPick={say} />
        {hasClip('n1-plain') && (
          <button type="button" className="quiet" aria-pressed={face === 'plain'} onClick={() => say('plain')}><Icon name="play" /> Now the plain voice, with no feeling</button>
        )}
        <p><a href="/results#ears">Can you tell the two voices apart?</a></p>
      </div>
      <div className="paper">
        <Performer drawing={DRAWINGS.king} mouth={MOUTHS.king} face={now} playing={playing} />
      </div>
    </section>
  )
}
