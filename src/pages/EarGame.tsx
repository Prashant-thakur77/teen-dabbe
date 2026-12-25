import { useCallback, useRef, useState } from 'react'
import type { Face } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { markHeard, myEar } from '../ear.ts'
import { loadFile, type Loaded } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { DRAWINGS, MOUTHS, type Figure } from '../../shared/drawings.ts'
import { Alert } from '../ui/Alert.tsx'
import { FacePicker, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

const ROUNDS = 6
const LISTEN_FIRST = 700
/** All lines of the game: twelve fitting ones and seven neutral ones. */
const LINES = 19

type Dealt = Awaited<ReturnType<typeof api.deal>>
type Answer = Awaited<ReturnType<typeof api.guess>> & { heard: Face }

/** Six lines, performed or flat. The visitor learns which only after the guess. */
export function EarGame() {
  const [step, setStep] = useState<'ready' | 'dealing' | 'guess' | 'answer' | 'end'>('ready')
  const [round, setRound] = useState<Dealt | null>(null)
  const [open, setOpen] = useState(false)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [say, setSay] = useState('')
  const [left, setLeft] = useState(() => LINES - myEar().seen.length)
  const { playing, play, stop } = usePlayer()
  const sound = useRef<Loaded | null>(null)
  const began = useRef(0)
  const main = useRef<HTMLButtonElement>(null)
  const last = answers.at(-1)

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
      try {
        const answer = await api.guess({ round: round.round, face, heardMs: performance.now() - began.current, player: myEar().player })
        markHeard(answer.lineId)
        setLeft(LINES - myEar().seen.length)
        setAnswers((all) => [...all, { ...answer, heard: face }])
        setStep('answer')
        if (sound.current) void play(sound.current)
        requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
      } catch (e) {
        setSay(e instanceof ApiFail ? e.message : 'That guess did not arrive. Try again.')
        setOpen(true)
      }
    },
    [round, play],
  )

  const next = () => {
    if (answers.length < ROUNDS && left > 0) return void deal()
    stop()
    setStep('end')
  }
  const score = (arm: 'latest' | 'flat') => {
    const mine = answers.filter((a) => a.arm === arm)
    return `${mine.filter((a) => a.right).length} of ${mine.length}`
  }
  const figure = (round?.figure ?? 'cat') as Figure

  return (
    <section className="same ears" id="ears" aria-labelledby="ear-game">
      <div className="paper">
        <Performer key={round?.round ?? 'none'} drawing={DRAWINGS[figure]} mouth={MOUTHS[figure]} face={step === 'answer' ? last!.meant : null} playing={playing} drawIn={!!round} />
      </div>
      <div className="same-words" aria-live="polite">
        {(step === 'ready' || step === 'dealing') && answers.length === 0 && (
          <>
            <h2 id="ear-game">How good is your ear?</h2>
            <p className="big">Six lines. Some are performed with a feeling. Some are read by a plain voice. Guess the face first, then see which it was.</p>
            <button type="button" className="button" disabled={step === 'dealing' || left === 0} onClick={() => void deal()}><Icon name="play" /> Play six lines</button>
            <p className="hint">{left === 0 ? 'You have heard them all.' : 'Your guesses are counted without your name.'}</p>
          </>
        )}
        {(step === 'guess' || (step === 'dealing' && answers.length > 0)) && (
          <>
            <h2 id="ear-game">Line {answers.length + 1}. Which face?</h2>
            <FacePicker label="Which face do you hear?" locked={!open} onPick={(f) => void pick(f)} />
            <button type="button" className="quiet" disabled={step === 'dealing'} onClick={() => sound.current && void play(sound.current)}><Icon name="again" /> Hear it again</button>
          </>
        )}
        {step === 'answer' && last && (
          <>
            <h2 id="ear-game">{last.right ? `Yes, ${faceWord(last.meant)}.` : `It was ${faceWord(last.meant)}. You heard ${faceWord(last.heard)}.`}</h2>
            <blockquote className="line">
              <p lang="hi">{last.line}</p>
              <p className="second">{last.english}</p>
            </blockquote>
            <p>{last.arm === 'latest' ? 'This one was performed.' : 'This was the plain voice. Nobody gave it a feeling.'}</p>
            <div className="row">
              <button ref={main} type="button" className="button" onClick={next}>{answers.length < ROUNDS && left > 0 ? 'Next line' : 'How did I do?'} <Icon name="next" /></button>
              <button type="button" className="quiet" onClick={() => sound.current && void play(sound.current)}><Icon name="again" /> Hear it again</button>
            </div>
          </>
        )}
        {step === 'ready' && answers.length > 0 && <button type="button" className="button" onClick={() => void deal()}><Icon name="again" /> Try again</button>}
        {step === 'end' && (
          <>
            <h2 id="ear-game">You heard {answers.filter((a) => a.right).length} of {answers.length}.</h2>
            <dl className="big">
              <dt>With the performed voice</dt>
              <dd>{score('latest')}</dd>
              <dt>With the plain voice</dt>
              <dd>{score('flat')}</dd>
            </dl>
            <div className="row">
              <a className="button" href="/results">Count mine too <Icon name="again" /></a>
              {left > 0 && <button type="button" className="quiet" onClick={() => { setAnswers([]); void deal() }}>More lines</button>}
            </div>
          </>
        )}
        {say && <Alert>{say}</Alert>}
      </div>
    </section>
  )
}
