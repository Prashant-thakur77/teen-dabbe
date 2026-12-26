import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { MOUTHS } from '../../shared/drawings.ts'
import { HOME_FOUR } from '../../shared/lines.ts'
import type { Face } from '../../shared/types.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Label } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { FacePicker, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { Stamp } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { stepDone } from '../keep.ts'
import { usePlayer } from '../usePlayer.ts'
import { Band } from './Band.tsx'
import { whenCalm } from './calm.ts'
import { usePoses } from './usePoses.ts'
import { Whole } from './Whole.tsx'
import { BOXES, FIRST_ASK, FIRST_TOLD, HERO, HERS, INKS, NAME } from './words.ts'
import { lessMotion } from '../ui/motion.ts'

/** Faces open a moment after the voice starts, so a guess is always about something heard. */
const LISTEN_FIRST = 700
/** A clip that has not come by now may still come, but nobody has to wait for it. */
const TOO_LATE = 8000
const HAS_HIS = hasClip(HOME_FOUR.id)
/** On a slow phone the king is already on the page when this script comes. He is not drawn a second time. */
const still = document.getElementById('first')
const WAS_THERE = !!still && Number(getComputedStyle(still).opacity) > 0

/** Whoever came from the page with the three steps gets a way back to the second one. */
const FROM_TRY = new URLSearchParams(location.search).has('try')
const BackToSteps = () => FROM_TRY && <a className="quiet" href="/try#step-2">Go on with step 2</a>

/** The next label slides in like a tray. Where the browser cannot do that, it is simply there. */
function slide(change: () => void) {
  if (!document.startViewTransition || lessMotion()) return change()
  document.startViewTransition(() => flushSync(change))
}

export function Game() {
  const [at, setAt] = useState(0)
  const [step, setStep] = useState<'ready' | 'guess' | 'answer' | 'end' | 'last'>('ready')
  const [guesses, setGuesses] = useState<Face[]>([])
  const [open, setOpen] = useState(false)
  const [heardOnce, setHeardOnce] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [inTamil, setInTamil] = useState(false)
  const { playing, play, stop } = usePlayer()
  const next = useRef<HTMLButtonElement>(null)
  const poses = usePoses()
  /** The newest tap, and what it is waiting for. */
  const tapped = useRef(0)
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const box = BOXES[at]!
  const guess = guesses[at] ?? null
  /** Known to the guesser by now. */
  const told = step === 'answer' ? box.face : null
  const known = step === 'answer' || step === 'end'
  /** The answer shows in the whole body, so the figure stands still until there is a guess. */
  const shown = (known && poses[box.id]) || { drawing: box.drawing, mouth: MOUTHS[box.figure] }
  const right = BOXES.filter((b, i) => i < HERS && guesses[i] === b.face).length
  const his = at === HERS
  const who = his ? 'he' : 'she'
  const Who = his ? 'He' : 'She'

  useEffect(() => whenCalm(async () => {
    for (const id of [...BOXES.map((b) => b.id), 'h4-ta']) await clip(id).catch(() => {})
  }), [])

  const listen = useCallback(async () => {
    setQuiet(false)
    setInTamil(false)
    if (step === 'ready') setStep('guess')
    const mine = ++tapped.current
    const openIn = (ms: number, silent: boolean) => {
      if (mine !== tapped.current) return
      clearTimeout(wait.current)
      wait.current = setTimeout(() => {
        setQuiet(silent)
        setOpen(true)
      }, ms)
    }
    openIn(TOO_LATE, true)
    const came = clip(box.id)
    came.then(() => openIn(LISTEN_FIRST, false), () => openIn(0, true))
    if (await play(came).catch(() => false)) setHeardOnce(true)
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
    // The last box may still be talking, or its clip may still be on the way.
    stop()
    tapped.current++
    clearTimeout(wait.current)
    slide(() => {
      setAt(n)
      setStep('ready')
      setOpen(false)
    })
  }
  const showAll = () => {
    stop()
    slide(() => setStep('last'))
  }
  useEffect(() => { if (step === 'end') stepDone(1) }, [step])
  const go = () => (at === HERS - 1 ? setStep('end') : his ? showAll() : openBox(at + 1))
  const over = step === 'end'

  const tap = <button type="button" className="button big tap-too" onClick={() => void listen()}>Tap {NAME[box.figure]} <span lang="hi" className="print">छुओ</span></button>
  const figure = (
    <button type="button" className={`figure tap${step === 'ready' ? ' waiting' : ''}`} onClick={() => void listen()}>
      <span className="unseen">Play {NAME[box.figure]}'s line. </span>
      <Shout playing={playing} />
      <Performer printed key={box.id} drawing={shown.drawing} mouth={shown.mouth} face={known ? box.face : null} playing={playing} drawIn={at > 0 || !WAS_THERE} />
      <Stamp face={told} />
    </button>
  )

  if (step === 'last') {
    return (
      <section aria-labelledby="hero">
        <Whole poses={poses} onAgain={() => { setGuesses([]); openBox(0) }}><BackToSteps /></Whole>
      </section>
    )
  }

  return (
    <section aria-labelledby="hero">
      <Label
        ink={INKS[at]!}
        face={over ? box.face : told}
        step={at === 0 ? step : `${step} later`}
        figure={figure}
        band={<Band at={at} over={over} heard={BOXES.map((_, i) => (i < at || told || over ? guesses[i] ?? null : null))} />}
      >
        <h1 id="hero">{HERO}</h1>
        <div className="panel" aria-live="polite">
          {step === 'ready' && (at === 0 ? (
            <>
              <div className="slip">
                <p className="lead told-first">{FIRST_TOLD}</p>
                <p className="lead ask-first">{FIRST_ASK}</p>
              </div>
              <div className="row">
                {tap}
                <a className="second-way" href="/make">Make one with your child</a>
              </div>
            </>
          ) : (
            <>
              <h2>{his ? 'Then her grandfather drew this.' : box.figure === 'cat' ? 'Box two. The cat knows something.' : 'Box three. The king again.'}</h2>
              <p className="lead">{his ? 'He spoke Tamil, and she hears it in Hindi. Which face did he pick?' : box.figure === 'cat' ? 'How does she say it?' : 'How does he say it this time?'}</p>
              <div className="row">{tap}</div>
            </>
          ))}
          {step === 'guess' && (
            <>
              <h2>Which face did {who} pick?</h2>
              <FacePicker label={`Which face did ${who} pick?`} locked={!open} onPick={pick} />
              <button type="button" className="quiet" onClick={() => void listen()}><Icon name="again" /> Hear it again</button>
              {at === 0 && !quiet && <p className="hint on-slip">Mithi picked the feeling. An AI voice from Sarvam says the line.</p>}
              {quiet ? <p className="hint">This clip did not load. Take a guess, or go on.</p> : heardOnce && at === 0 && <p className="hint">Heard nothing? Turn the sound up.</p>}
            </>
          )}
          {step === 'answer' && (
            <>
              <h2>{guess === box.face ? `Yes. ${Who} picked ${faceWord(box.face)}.` : `${Who} picked ${faceWord(box.face)}. You heard ${faceWord(guess!)}.`}</h2>
              <blockquote className={`acts print as-${box.face}`}>
                <SpokenLine line={box.line} lang="hi-IN" beats={beatsIn(box.id)} playing={inTamil ? null : playing} />
                {his && <SpokenLine line={HOME_FOUR.tamil} lang="ta-IN" beats={beatsIn('h4-ta')} playing={inTamil ? playing : null} />}
                <p className="second">{box.english}</p>
              </blockquote>
              <div className="row">
                <button ref={next} type="button" className="button" onClick={go}>{at === HERS - 1 ? 'How did I do?' : his ? 'See all four boxes' : 'Next box'} <Icon name="next" /></button>
                <button type="button" className="quiet" onClick={() => { setInTamil(false); play(clip(box.id)).catch(() => {}) }}><Icon name="again" /> {his ? 'In her Hindi' : 'Hear it again'}</button>
                {his && <button type="button" className="quiet" onClick={() => { setInTamil(true); play(clip('h4-ta')).catch(() => {}) }}><Icon name="play" /> In his Tamil</button>}
              </div>
            </>
          )}
          {step === 'end' && (
            <>
              <h2>You heard {right} of 3.</h2>
              <p className="lead">Nobody told you the feeling. You heard it. Her grandfather guessed too, in Tamil. Then he drew box four.</p>
              <div className="row">
                {HAS_HIS && <button type="button" className="button" onClick={() => openBox(HERS)}>Open his box <Icon name="next" /></button>}
                <a className={HAS_HIS ? 'quiet' : 'button'} href="/make">Make yours</a>
                <BackToSteps />
              </div>
            </>
          )}
        </div>
      </Label>
    </section>
  )
}
