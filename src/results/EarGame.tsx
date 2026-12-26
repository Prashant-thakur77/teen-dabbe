import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { DRAWINGS, MOUTHS, type Figure } from '../../shared/drawings.ts'
import type { Face } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { markHeard, myEar } from '../ear.ts'
import { whenCalm } from '../home/calm.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { loadFile, type Loaded } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { Alert } from '../ui/Alert.tsx'
import { FaceIcon, FacePicker, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { Stamp } from '../ui/Reveal.tsx'
import { usePlayer } from '../usePlayer.ts'
import { SpokenLine } from '../ui/SpokenLine.tsx'

const ROUNDS = 6
const LISTEN_FIRST = 700
/** All lines of the game: twelve fitting ones and seven neutral ones. */
const LINES = 19

type Dealt = Awaited<ReturnType<typeof api.deal>>
type Answer = Awaited<ReturnType<typeof api.guess>> & { heard: Face }
type Bodies = typeof import('../../shared/bodies.ts').BODIES

/** Six lines, performed or flat. The visitor learns which only after the guess. `foot` stands beside the six boxes. `onCounted` is called when a guess has arrived. */
export function EarGame({ title, foot, onCounted }: { title: ReactNode; foot: ReactNode; onCounted?: () => void }) {
  const [step, setStep] = useState<'ready' | 'dealing' | 'guess' | 'answer' | 'end'>('ready')
  const [round, setRound] = useState<Dealt | null>(null)
  const [open, setOpen] = useState(false)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [say, setSay] = useState('')
  const [left, setLeft] = useState(() => LINES - myEar().seen.length)
  const [bodies, setBodies] = useState<Bodies | null>(null)
  const { playing, play, stop } = usePlayer()
  const sound = useRef<Loaded | null>(null)
  const began = useRef(0)
  const main = useRef<HTMLButtonElement>(null)
  const last = answers.at(-1)
  /** The plain voice had no feeling in it, so its answer puts none on the page. */
  const plain = step === 'answer' && last!.arm === 'flat'
  const told = step === 'answer' && !plain ? last!.meant : null
  const rounds = Math.min(ROUNDS, answers.length + left)
  const more = answers.length < ROUNDS && left > 0

  useEffect(() => whenCalm(() => void import('../../shared/bodies.ts').then((m) => setBodies(m.BODIES)).catch(() => {})), [])

  const dealing = step === 'dealing'
  const deal = useCallback(async () => {
    setStep('dealing')
    setOpen(false)
    setSay('')
    try {
      await play(
        api.deal(myEar().seen).then(async (dealt) => {
          sound.current = await loadFile(dealt.clip)
          setRound(dealt)
          setStep('guess')
          began.current = performance.now()
          setTimeout(() => setOpen(true), LISTEN_FIRST)
          return sound.current
        }),
      )
    } catch (e) {
      setStep('ready')
      setSay(e instanceof ApiFail ? (e.code === 'offline' ? 'The ear game needs the internet.' : e.message) : 'That clip did not load. Try again.')
    }
  }, [play])

  const pick = useCallback(
    async (face: Face) => {
      if (!round) return
      setOpen(false)
      setSay('')
      try {
        const answer = await api.guess({ round: round.round, face, heardMs: performance.now() - began.current, player: myEar().player })
        markHeard(answer.lineId)
        onCounted?.()
        setLeft(LINES - myEar().seen.length)
        setAnswers((all) => [...all, { ...answer, heard: face }])
        setStep('answer')
        if (sound.current) void play(sound.current)
        requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
      } catch (e) {
        setSay(e instanceof ApiFail ? e.message : 'That guess did not arrive. Try again.')
        // A round that was left lying for half an hour is over. The button for the next one comes back.
        if (e instanceof ApiFail && e.code === 'gone') {
          stop()
          setStep('ready')
        } else setOpen(true)
      }
    },
    [round, play, stop, onCounted],
  )

  const next = () => {
    if (more) return void deal()
    stop()
    setStep('end')
  }
  const again = () => sound.current && void play(sound.current)
  const score = (arm: 'latest' | 'flat') => {
    const mine = answers.filter((a) => a.arm === arm)
    return `${mine.filter((a) => a.right).length} of ${mine.length}`
  }
  const figure = (round?.figure ?? 'elephant') as Figure
  const body = (told && bodies?.[figure][told]) || { drawing: DRAWINGS[figure], mouth: MOUTHS[figure] }
  const waiting = step === 'ready' || (step === 'dealing' && answers.length === 0)
  const listening = step === 'guess' || (step === 'dealing' && answers.length > 0)
  const nth = Math.min(answers.length + 1, ROUNDS)

  return (
    <section className="results-open" id="ears" data-ink="elephant" data-step={waiting ? 'ready' : step} data-face={told ?? undefined} aria-label="The ear game">
      {told && <div key={answers.length} className="reprint-say" aria-hidden="true" />}
      <div className="results-say">
        <h1>{title}</h1>
        <div className="panel" aria-live="polite">
          {waiting && (
            <p className="lead">{left === 0 && answers.length === 0 ? 'You have heard all our lines. Come back when there are new ones.' : 'Six lines. Some are performed with a feeling, some are read by a plain voice. Play one and tap the face you hear.'}</p>
          )}
          {listening && <h2>Line {nth}. Which face?</h2>}
          {step === 'answer' && last && (
            <>
              <h2>{plain ? 'That was the plain voice.' : last.right ? `Yes, ${faceWord(last.meant)}.` : `It was ${faceWord(last.meant)}. You heard ${faceWord(last.heard)}.`}</h2>
              {plain && <p className="plain-so">The line was written to be {faceWord(last.meant)}. You heard {faceWord(last.heard)}{last.right && ' too'}.</p>}
              <blockquote className={`acts ${last.arm === 'latest' ? `as-${last.meant}` : 'as-read'}`}>
                <SpokenLine line={last.line} lang="hi-IN" playing={null} />
                <p className="second">{last.english}</p>
              </blockquote>
              {!plain && <p className="arm">This one was performed.</p>}
            </>
          )}
          {step === 'end' && (
            <>
              <h2>You heard {answers.filter((a) => a.right).length} of {answers.length}.</h2>
              <dl className="big">
                <dt>With the performed voice</dt>
                <dd>{score('latest')}</dd>
                <dt>With the plain voice</dt>
                <dd>{score('flat')}</dd>
              </dl>
            </>
          )}
        </div>
        {(waiting || listening) && (left > 0 || listening) && (
          <>
            <div className="row">
              {waiting
                ? <button type="button" className="button big" aria-disabled={dealing} onClick={() => !dealing && void deal()}><Icon name="play" /> Play line {nth} of {rounds}</button>
                : <button type="button" className="button big quiet-big" aria-disabled={dealing} onClick={() => !dealing && again()}><Icon name="again" /> Hear it again</button>}
              {waiting && <p className="hint">Your guesses are counted without your name.</p>}
            </div>
            <FacePicker label="Which face do you hear?" locked={!open} onPick={(f) => void pick(f)} />
          </>
        )}
        {step === 'answer' && (
          <div className="row">
            <button ref={main} type="button" className="button big" onClick={next}>{more ? `Play line ${answers.length + 1} of ${rounds}` : 'How did I do?'} <Icon name={more ? 'play' : 'next'} /></button>
            <button type="button" className="quiet" onClick={again}><Icon name="again" /> Hear it again</button>
          </div>
        )}
        {step === 'end' && (
          <div className="row">
            <a className="button" href="/results">Count mine too <Icon name="again" /></a>
            {left > 0 && <button type="button" className="quiet" onClick={() => { setAnswers([]); void deal() }}>More lines</button>}
          </div>
        )}
        {say && <Alert>{say}</Alert>}
      </div>
      <div className="results-figure" data-face={told ?? (plain ? 'plain' : undefined)}>
        <Rays />
        {(told || plain) && <div key={answers.length} className="reprint" aria-hidden="true"><Rays /></div>}
        <Sun />
        <div className="figure">
          <Shout playing={playing} />
          <Performer printed key={round?.round ?? 'none'} drawing={body.drawing} mouth={body.mouth} face={told} playing={playing} drawIn />
          <Stamp face={told} />
        </div>
      </div>
      <div className="grass" aria-hidden="true" />
      <div className="results-band">
        <ol className="six" aria-label="Your six guesses">
          {Array.from({ length: ROUNDS }, (_, i) => {
            const a = answers[i]
            return (
              <li key={i} className={a ? (a.arm === 'flat' ? 'hollow' : a.right ? 'right' : 'wrong') : i === answers.length && step !== 'end' ? 'on' : ''}>
                {a ? (<>{a.arm === 'latest' && <><FaceIcon face={a.meant} /><Icon name={a.right ? 'yes' : 'no'} /></>}<span className="unseen">Line {i + 1} was {a.arm === 'flat' && 'the plain voice. It was written to be '}{faceWord(a.meant)}. {a.right ? 'You heard it.' : `You heard ${faceWord(a.heard)}.`}</span></>) : <b>{i + 1}</b>}
              </li>
            )
          })}
        </ol>
        <div className="results-notes">{foot}</div>
      </div>
    </section>
  )
}
