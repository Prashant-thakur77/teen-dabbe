import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { figureAt } from '../../shared/figures.ts'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { LANGS, LIMITS, type Lang, type Stroke, type VoiceId } from '../../shared/types.ts'
import { clearDraft, emptyBox, loadDraft, saveDraft, type Box, type Step } from '../make/draft.ts'
import { FaceStep } from '../make/FaceStep.tsx'
import { HearStep } from '../make/HearStep.tsx'
import { SayStep } from '../make/SayStep.tsx'
import { TouchStep } from '../make/TouchStep.tsx'
import { loadClip, type Loaded } from '../sound.ts'
import { Board } from '../stage/Board.tsx'
import { CRAYONS } from '../stage/crayon.ts'
import { Performer } from '../stage/Performer.tsx'
import { Brand, Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

const CRAYON_NAMES = ['Black', 'Red', 'Orange', 'Green', 'Blue', 'Pink']
const TITLES = ['Draw the first bit.', 'Then what happens?', 'And how does it end?']

export function Make() {
  const [draft] = useState(loadDraft)
  const [lang, setLang] = useState<Lang>(draft.lang)
  const [boxes, setBoxes] = useState<Box[]>(draft.boxes)
  const [at, setAt] = useState(draft.at)
  const [colour, setColour] = useState(0)
  const [thick, setThick] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [note, setNote] = useState('')
  const player = usePlayer()
  const box = boxes[at] ?? null
  const done = at > 2

  useEffect(() => saveDraft({ lang, boxes, at }), [lang, boxes, at])

  const change = useCallback((part: Partial<Box>, n = at) => {
    setBoxes((all) => all.map((b, i) => (i === n ? { ...b, ...part } : b)))
  }, [at])

  const goTo = (n: number) => {
    player.stop()
    setNote('')
    setWaiting(false)
    setAt(n)
  }

  const touch = (x: number, y: number) => {
    if (!box) return
    const members = figureAt(box.strokes, { x, y })
    if (members.length === 0) return setNote('Touch the one who is talking.')
    setNote('')
    change({ mouth: { x: Math.round(x), y: Math.round(y) } })
  }

  const addStroke = (s: Stroke) => {
    const points = box!.strokes.reduce((sum, b) => sum + b.p.length, s.p.length)
    if (points > LIMITS.points || box!.strokes.length >= LIMITS.strokes - 1) setNote('This box is full. Undo a little?')
    if (points <= LIMITS.points) change({ strokes: [...box!.strokes, s] })
  }

  const step: Step = box?.step ?? 'draw'
  const drawing = useMemo(() => ({ strokes: box?.strokes ?? [] }), [box?.strokes])

  return (
    <div className="page make">
      <header className="top">
        <Brand />
        <label className="speaks">
          <span>She speaks</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} disabled={boxes.some((b) => b.take)}>
            {LANGS.map((l) => <option key={l} value={l} lang={webLang(l)}>{LANGUAGES[l].own}</option>)}
          </select>
        </label>
      </header>

      <main>
        <ol className="tiles small" aria-label="Your three boxes">
          {boxes.map((b, i) => (
            <li key={i} className={i === at ? 'on' : b.step === 'done' ? 'done' : ''}>
              <button type="button" className="tile" aria-label={`Box ${i + 1}`} aria-current={i === at} disabled={i > at && b.strokes.length === 0 && boxes[i - 1]?.step !== 'done'} onClick={() => goTo(i)}>
                {b.strokes.length ? <Still strokes={b.strokes} /> : <b>{i + 1}</b>}
              </button>
            </li>
          ))}
        </ol>

        {box && !done && (
          <section className="bench" aria-labelledby="step">
            <div className="bench-paper">
              <div className="paper">
                {step === 'draw' ? (
                  <Board strokes={box.strokes} colour={colour} width={thick ? 26 : 13} onStroke={addStroke} label={`Paper for box ${at + 1}. ${box.strokes.length} crayon lines.`} />
                ) : (
                  <Performer drawing={drawing} {...(box.mouth ? { mouth: box.mouth } : {})} face={box.face} playing={player.playing} waiting={waiting} />
                )}
                {step === 'touch' && box.mouth && <span key={`${box.mouth.x},${box.mouth.y}`} className="mouth-mark" style={{ left: `${box.mouth.x / 10}%`, top: `${box.mouth.y / 10}%` }} />}
                {step === 'touch' && (
                  <button
                    type="button"
                    className="touch-layer"
                    aria-label="Touch the one who is talking"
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
                  <div className="row" role="group" aria-label="Crayons">
                    {CRAYONS.map((c, i) => (
                      <button key={c} type="button" className="crayon" style={{ background: c }} aria-label={CRAYON_NAMES[i]} aria-pressed={i === colour} onClick={() => setColour(i)} />
                    ))}
                  </div>
                  <div className="row">
                    <button type="button" className="tool" aria-pressed={thick} aria-label="Thick crayon" onClick={() => setThick(!thick)}><span className={thick ? 'nib thick' : 'nib'} /></button>
                    <button type="button" className="tool" aria-label="Undo" disabled={!box.strokes.length} onClick={() => { change({ strokes: box.strokes.slice(0, -1) }); setNote('') }}><Icon name="undo" /></button>
                    <button type="button" className="tool" aria-label="Clear this box" disabled={!box.strokes.length} onClick={() => { change({ ...emptyBox() }); setNote('') }}><Icon name="bin" /></button>
                  </div>
                </div>
              )}
            </div>

            <div className="bench-panel">
              {step === 'draw' && (
                <>
                  <h1 id="step">{TITLES[at]}</h1>
                  <p className="big">Any scribble will do. She holds the crayon.</p>
                  <button type="button" className="button" disabled={!box.strokes.length} onClick={() => { setNote(''); change({ step: 'touch', take: null, face: null, trace: [], tries: 0 }) }}>Done drawing <Icon name="next" /></button>
                </>
              )}
              {step === 'touch' && (
                <TouchStep
                  box={box}
                  onVoice={(voice: VoiceId) => change({ voice })}
                  play={player.play}
                  onBack={() => change({ step: 'draw', mouth: undefined })}
                  onSilent={() => { change({ step: 'done', plays: 'silent' }); goTo(at + 1) }}
                  onDone={() => change({ step: 'say' })}
                />
              )}
              {step === 'say' && <SayStep box={box} lang={lang} play={player.play} stop={player.stop} onChange={change} />}
              {step === 'face' && <FaceStep box={box} onBack={() => change({ step: 'say' })} onPick={(face) => change({ face, step: 'hear', take: null, tries: 0 })} />}
              {step === 'hear' && (
                <HearStep key={at} box={box} n={at} lang={lang} player={player} onWaiting={setWaiting} onChange={change} onNext={() => { change({ step: 'done' }); goTo(at + 1) }} />
              )}
              {step === 'done' && (
                <>
                  <h1 id="step">Box {at + 1} is ready.</h1>
                  <div className="row">
                    <button type="button" className="button" onClick={() => goTo(Math.max(at + 1, boxes.findIndex((b) => b.step !== 'done')))}>Go on <Icon name="next" /></button>
                    <button type="button" className="quiet" onClick={() => change({ step: box.plays === 'silent' ? 'touch' : 'hear' })}>Open this box again</button>
                  </div>
                </>
              )}
              {note && <p className="hint" role="status">{note}</p>}
            </div>
          </section>
        )}

        {done && (
          <Whole
            boxes={boxes}
            onOpen={goTo}
            onAgain={() => {
              clearDraft()
              setBoxes([emptyBox(), emptyBox(), emptyBox()])
              goTo(0)
            }}
          />
        )}
      </main>
      <Foot />
    </div>
  )
}

function Still({ strokes }: { strokes: Stroke[] }) {
  const drawing = useMemo(() => ({ strokes }), [strokes])
  return <Performer tiny drawing={drawing} face={null} playing={null} />
}

/** The finished comic. Each box waits for the one before it. */
function Whole({ boxes, onOpen, onAgain }: { boxes: Box[]; onOpen(n: number): void; onAgain(): void }) {
  const { playing, play, stop } = usePlayer()
  const [now, setNow] = useState<number | null>(null)
  const running = useRef(0)
  const drawings = useMemo(() => boxes.map((b) => ({ strokes: b.strokes })), [boxes])

  const show = async (from = 0, only = false) => {
    const mine = ++running.current
    for (let i = from; i < boxes.length; i++) {
      const sound: Promise<Loaded> | null = soundOf(boxes[i]!)
      setNow(i)
      if (sound) {
        const whole = await play(sound).catch(() => false)
        if (mine !== running.current) return
        if (!whole) break
        await new Promise((r) => setTimeout(r, 450))
      } else {
        await new Promise((r) => setTimeout(r, 1400))
      }
      if (mine !== running.current) return
      if (only) break
    }
    setNow(null)
  }

  return (
    <section className="whole" aria-labelledby="whole">
      <h1 id="whole">Three boxes. Your comic.</h1>
      <div className="strip">
        {boxes.map((b, i) => (
          <button key={i} type="button" className={`paper${now === i ? ' speaking' : ''}`} aria-label={`Play box ${i + 1}`} onClick={() => void show(i, true)}>
            <Performer drawing={drawings[i]!} {...(b.mouth ? { mouth: b.mouth } : {})} face={b.face} playing={now === i ? playing : null} />
          </button>
        ))}
      </div>
      <div className="row">
        {now === null ? (
          <button type="button" className="button" onClick={() => void show()}><Icon name="play" /> Play it all</button>
        ) : (
          <button type="button" className="button" onClick={() => { running.current++; stop(); setNow(null) }}><Icon name="stop" /> Stop</button>
        )}
        <button type="button" className="quiet" onClick={() => onOpen(0)}>Change a box</button>
        <button type="button" className="quiet" onClick={onAgain}><Icon name="bin" /> Start a new comic</button>
      </div>
    </section>
  )
}

function soundOf(b: Box): Promise<Loaded> | null {
  if (b.plays === 'own' && b.own) return loadClip(b.own)
  return b.take ? loadClip(b.take.clip) : null
}
