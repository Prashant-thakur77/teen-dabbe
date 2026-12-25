import { useMemo, useState, type ReactNode } from 'react'
import { DRAWINGS, MOUTHS, type Figure } from '../../shared/drawings.ts'
import { figureAt, type Actor } from '../../shared/figures.ts'
import type { SaidKey } from '../../shared/page-voice.ts'
import { LIMITS, type Lang, type Stroke } from '../../shared/types.ts'
import { Board } from '../stage/Board.tsx'
import { CRAYONS } from '../stage/colours.ts'
import { Performer } from '../stage/Performer.tsx'
import { useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { Hunkara } from '../ui/Hunkara.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'
import { useTop } from '../useTop.ts'
import { drawingOf, emptyBox, hasInk, type Box } from './draft.ts'
import { FaceStep } from './FaceStep.tsx'
import { HearStep } from './HearStep.tsx'
import { SayStep } from './SayStep.tsx'
import { TouchStep } from './TouchStep.tsx'

const READY = Object.keys(DRAWINGS) as Figure[]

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
  onChange(p: Partial<Box>): void
  onNext(): void
  /** Shown in place of the steps once this box is done. */
  finished: ReactNode
}

/** One box, from bare paper to a figure that speaks: draw, touch, say, pick a face, hear. */
export function Bench({ box, lang, adult = false, title, under, speaks, cast = [], next, boardLabel, onChange, onNext, finished }: Props) {
  const t = useText()
  const [colour, setColour] = useState(0)
  const [thick, setThick] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [note, setNote] = useState('')
  /** Rings the place that was just touched. */
  const [ring, setRing] = useState(false)
  const player = usePlayer()
  const drawing = useMemo(() => drawingOf(box), [box.strokes, box.image])
  const { step } = box
  useTop(step)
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
  /** Any step may end the box as a silent one. */
  const change = (p: Partial<Box>) => (p.step === 'done' && p.plays === 'silent' ? silent() : onChange(p))

  return (
    <section className={`bench${step === 'draw' || (step === 'touch' && !box.mouth) ? '' : ' talks'}`} aria-labelledby="step">
      <div className="bench-paper">
        <div className="paper">
          {step === 'draw' ? (
            <Board strokes={box.strokes} image={box.image} colour={colour} width={thick ? 26 : 13} onStroke={addStroke} label={boardLabel} />
          ) : (
            <Performer drawing={drawing} {...(box.mouth ? { mouth: box.mouth } : {})} face={box.face} playing={player.playing} waiting={waiting} />
          )}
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
            <div className="row" role="group" aria-label={t.crayons}>
              {CRAYONS.map((c, i) => (
                <button key={c} type="button" className="crayon" style={{ background: c }} aria-label={t.colours[`c${i}` as 'c0']} aria-pressed={i === colour} onClick={() => setColour(i)} />
              ))}
            </div>
            <button type="button" className="tool" aria-pressed={thick} aria-label={t.thick} onClick={() => setThick(!thick)}><span className={thick ? 'nib thick' : 'nib'} /></button>
            <div className="row undo">
              <button type="button" className="tool" aria-label={t.undo} disabled={!box.strokes.length} onClick={() => { onChange({ strokes: box.strokes.slice(0, -1) }); setNote('') }}><Icon name="undo" /></button>
              <button type="button" className="tool" aria-label={t.clear} disabled={!hasInk(box)} onClick={() => { onChange({ ...emptyBox() }); setNote('') }}><Icon name="bin" /></button>
            </div>
          </div>
        )}
      </div>

      <div className="bench-panel">
        {step === 'draw' && (
          <>
            {box.asked ? <Hunkara asked={box.asked} aloud={!hasInk(box)} /> : <Ask of={title} />}
            {hasInk(box) ? (
              <button type="button" className="button" onClick={() => { setNote(''); onChange({ step: 'touch', take: null, face: box.image ? box.face : null, trace: [], tries: 0 }) }}>{t.doneDrawing} <Icon name="next" /></button>
            ) : (
              <>
                {cast.length > 0 && (
                  <div className="ready-made" role="group" aria-label={t.bringBack}>
                    <p>{t.bringBack}</p>
                    {cast.map(({ drawing: d, mouth, voice }, i) => (
                      <button key={i} type="button" className="tile" aria-label={`${t.bringBack} ${i + 1}`} onClick={() => { setNote(''); scrollTo(0, 0); onChange({ strokes: d.strokes, image: d.image, mouth, ...(voice ? { voice } : {}) }) }}>
                        <Performer tiny drawing={d} face={null} playing={null} />
                      </button>
                    ))}
                  </div>
                )}
                <p className="big">{under}</p>
                {speaks}
                <div className="ready-made" role="group" aria-label={t.borrow}>
                  <p className="hint">{t.borrow}</p>
                  {READY.map((f, i) => (
                  <button key={f} type="button" className="tile" aria-label={`${t.borrow} ${i + 1}`} onClick={() => { setNote(''); onChange({ strokes: DRAWINGS[f].strokes, mouth: MOUTHS[f], step: 'touch' }) }}>
                    <Performer tiny drawing={DRAWINGS[f]} face={null} playing={null} />
                  </button>
                ))}
                </div>
              </>
            )}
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
