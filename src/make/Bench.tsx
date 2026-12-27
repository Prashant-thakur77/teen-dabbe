import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { stepDone } from '../keep.ts'
import { DRAWINGS, MOUTHS, type Figure } from '../../shared/drawings.ts'
import { figureAt, type Actor } from '../../shared/figures.ts'
import type { SaidKey } from '../../shared/page-voice.ts'
import { scribble } from '../../shared/scribble.ts'
import { LIMITS, type Lang, type Stroke } from '../../shared/types.ts'
import { Board } from '../stage/Board.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Sticks } from '../stage/Sticks.tsx'
import { useBody } from '../stage/useBody.ts'
import { useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { Hunkara, Nods } from '../ui/Hunkara.tsx'
import { Icon } from '../ui/icons.tsx'
import { Burst, Mood, Stamp } from '../ui/Reveal.tsx'
import { usePlayer } from '../usePlayer.ts'
import { useTop } from '../useTop.ts'
import { drawingOf, emptyBox, feltIn, hasInk, type Box } from './draft.ts'
import { FaceStep } from './FaceStep.tsx'
import { HearStep } from './HearStep.tsx'
import { SayStep } from './SayStep.tsx'
import { TouchStep } from './TouchStep.tsx'

const READY = Object.keys(DRAWINGS) as Figure[]
/** As many figures as stand in one row. */
const ROW = 4

/** Whether somebody from the story is one of the ready figures. */
const isReady = ({ strokes }: Actor['drawing'], f: Figure) =>
  strokes.length > 0 && strokes.every((s) => DRAWINGS[f].strokes.some((r) => r.c === s.c && r.p.length === s.p.length && Math.abs(r.p[0]! - s.p[0]!) < 1 && Math.abs(r.p.at(-1)! - s.p.at(-1)!) < 1))

type Props = {
  box: Box
  lang: Lang
  adult?: boolean
  title: SaidKey
  under: string
  /** Which language the words will be in. Asked while the paper is bare. */
  speaks?: ReactNode
  /** Those who have been in the story. With one tap they stand on the bare paper, and she can draw around them. */
  cast?: Actor[]
  /** What the last button says. */
  next: string
  boardLabel: string
  /** The boxes of the story, to look back or to go on. */
  boxes?: ReactNode
  onChange(p: Partial<Box>): void
  onNext(): void
  /** Shown in place of the steps once this box is done. */
  finished: ReactNode
}

/** One box, from bare paper to a figure that speaks: draw, touch, say, pick a face, hear. */
export function Bench({ box, lang, adult = false, title, under, speaks, cast = [], next, boardLabel, boxes, onChange, onNext, finished }: Props) {
  const t = useText()
  const [colour, setColour] = useState(0)
  const [thick, setThick] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [note, setNote] = useState('')
  /** What the bin took. One step back brings it home. */
  const [wiped, setWiped] = useState<Box | null>(null)
  /** Rings the place that was just touched. */
  const [ring, setRing] = useState(false)
  /** A grown-up sees the paper first. The figures who could stand on it come with one tap. */
  const [lends, setLends] = useState(!adult)
  /** The line that was put there for her, and which one it was. */
  const [given, setGiven] = useState<{ n: number; line: Stroke } | null>(null)
  const ready = useMemo(() => READY.filter((f) => !cast.some((c) => isReady(c.drawing, f))).slice(0, Math.max(0, ROW - cast.length)), [cast])
  const player = usePlayer()
  const drawing = useMemo(() => drawingOf(box), [box.strokes, box.image])
  const { step } = box
  const felt = waiting ? null : feltIn(box)
  /** Nothing is on the paper but that line. */
  const onlyGiven = !!given && box.strokes.length === 1 && box.strokes[0]!.p.join() === given.line.p.join()
  const give = () => {
    const n = given ? given.n + 1 : Math.floor(Math.random() * 1000)
    const line = scribble(n)
    setNote('')
    setGiven({ n, line })
    onChange({ strokes: [line] })
  }
  const body = useBody(drawing, box.mouth, felt)
  useTop(step)
  useEffect(() => { if (step === 'done' && !adult) stepDone(3) }, [step, adult])
  /** On the paper sheet the words and the face may be there before anyone has spoken. */
  const afterTouch = !box.image || !box.line || box.take ? 'say' : box.face ? 'hear' : 'face'

  const touch = (x: number, y: number) => {
    if (!box.image && figureAt(box.strokes, { x, y }).length === 0) return setNote(t.touchOne)
    setNote('')
    setRing(true)
    onChange({ mouth: { x: Math.round(x), y: Math.round(y) } })
  }
  const addStroke = (s: Stroke) => {
    const points = box.strokes.reduce((sum, b) => sum + b.p.length, s.p.length) / 2
    if (points > LIMITS.points || box.strokes.length >= LIMITS.strokes - 1) setNote(t.full)
    if (points <= LIMITS.points) onChange({ strokes: [...box.strokes, s] })
  }
  const silent = () => {
    onChange({ step: 'done', plays: 'silent', take: null, line: '', lang: undefined })
    onNext()
  }
  const back = () => {
    setNote('')
    if (box.strokes.length) return onChange({ strokes: box.strokes.slice(0, -1) })
    if (wiped) onChange(wiped)
    setWiped(null)
  }
  /** Any step may end the box as a silent one. */
  const change = (p: Partial<Box>) => (p.step === 'done' && p.plays === 'silent' ? silent() : onChange(p))

  return (
    <section className={`bench${step === 'draw' || (step === 'touch' && !box.mouth) ? '' : ' talks'}`} aria-labelledby="step" data-step={step}>
      <Mood face={felt} mouth={box.mouth} />
      {boxes}
      {step === 'draw' && <div className="bench-head">{onlyGiven ? <h1 id="step" className="hides" aria-live="polite">{t.hides}</h1> : box.asked ? <Hunkara key={box.asked.about} asked={box.asked} aloud={!hasInk(box)} /> : <Ask of={title} />}</div>}
      <div className="bench-paper">
        <div className="paper">
          <Burst face={felt} mouth={box.mouth} />
          {step === 'draw' ? (
            <Board strokes={box.strokes} image={box.image} colour={colour} width={thick ? 26 : 13} onStroke={addStroke} label={boardLabel} />
          ) : (
            <Performer {...body} face={box.face} playing={player.playing} waiting={waiting} />
          )}
          <Stamp face={felt} />
          {step === 'touch' && ring && box.mouth && (
            <span key={`${box.mouth.x},${box.mouth.y}`} className="mouth-mark" style={{ left: `${box.mouth.x / 10}%`, top: `${box.mouth.y / 10}%` }} />
          )}
          {step === 'touch' && (
            <button
              type="button"
              className="touch-layer"
              aria-label={t.touchOne}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                // A key press has no place, so it means the middle of the drawing.
                if (e.detail === 0) return touch(500, 500)
                touch(((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.height) * 1000)
              }}
            />
          )}
        </div>
        {step === 'draw' && (
          <div className="crayons">
            <Sticks colour={colour} onPick={setColour} />
            <button type="button" className="tool" aria-pressed={thick} aria-label={t.thick} onClick={() => setThick(!thick)}><span className={thick ? 'nib thick' : 'nib'} /></button>
            {(!hasInk(box) || onlyGiven) && <button type="button" className="tool given" aria-label={t.scribble} onClick={give}><Icon name="scribble" /><span>{t.scribble}</span></button>}
            <div className="row undo">
              <button type="button" className="tool" aria-label={t.undo} disabled={hasInk(box) ? !box.strokes.length : !wiped} onClick={back}><Icon name="undo" /></button>
              <button type="button" className="tool" aria-label={t.clear} disabled={!hasInk(box)} onClick={() => { setWiped(box); onChange({ ...emptyBox() }); setNote('') }}><Icon name="bin" /></button>
            </div>
          </div>
        )}
      </div>

      <div className="bench-panel">
        {step === 'draw' && (
          <>
            {hasInk(box) && !onlyGiven ? <Nods to={box.strokes.length} lang={lang} /> : (
              <div className="bare">
                <p className="big">{under}</p>
                {speaks}
                {lends ? (
                  <div className="ready-made" role="group" aria-label={t.borrow}>
                    <p>{t.borrow}</p>
                    {cast.slice(-ROW).map(({ drawing: d, mouth, voice }, i) => (
                      <button key={i} type="button" className="tile" aria-label={`${t.bringBack} ${i + 1}`} onClick={() => { setNote(''); scrollTo(0, 0); onChange({ strokes: d.strokes, image: d.image, mouth, ...(voice ? { voice } : {}) }) }}>
                        <Performer drawing={d} face={null} playing={null} />
                      </button>
                    ))}
                    {ready.map((f, i) => (
                      <button key={f} type="button" className="tile" aria-label={`${t.borrow} ${i + 1}`} onClick={() => { setNote(''); onChange({ strokes: DRAWINGS[f].strokes, mouth: MOUTHS[f], step: 'touch' }) }}>
                        <Performer drawing={DRAWINGS[f]} face={null} playing={null} />
                      </button>
                    ))}
                  </div>
                ) : <button type="button" className="quiet lends" onClick={() => setLends(true)}>{t.borrow}</button>}
              </div>
            )}
            <button type="button" className="button fills" disabled={!hasInk(box)} onClick={() => { setNote(''); onChange({ step: 'touch', take: null, face: box.image ? box.face : null, trace: [], tries: 0 }) }}>{t.doneDrawing} <Icon name="next" /></button>
          </>
        )}
        {step === 'touch' && (
          <TouchStep box={box} onVoice={(voice) => onChange({ voice })} play={player.play} onBack={() => onChange({ step: 'draw', mouth: undefined })} onSilent={silent} onDone={() => { setNote(''); onChange({ step: afterTouch }) }} />
        )}
        {step === 'say' && <SayStep box={box} lang={lang} adult={adult} speaks={speaks} play={player.play} stop={player.stop} onChange={change} />}
        {step === 'face' && <FaceStep box={box} lang={box.lang ?? lang} onBack={() => onChange({ step: 'say' })} onPick={(face) => onChange({ face, step: 'hear', take: null, tries: 0 })} />}
        {step === 'hear' && <HearStep box={box} next={next} lang={box.lang ?? lang} player={player} onWaiting={setWaiting} onChange={onChange} onNext={() => { player.stop(); onChange({ step: 'done' }); onNext() }} />}
        {step === 'done' && finished}
        {note && <p className="hint" role="status">{note}</p>}
      </div>
    </section>
  )
}
