import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { LANGS, type Drawing, type Lang } from '../../shared/types.ts'
import { Bench } from '../make/Bench.tsx'
import { clearDraft, drawingOf, emptyBox, hasInk, loadDraft, saveDraft, type Box } from '../make/draft.ts'
import { GrownUp } from '../make/GrownUp.tsx'
import { hush, loadClip, type Loaded } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { Brand, Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

const TITLES = ['Draw the first bit.', 'Then what happens?', 'And how does it end?']

export function Make() {
  const [draft] = useState(loadDraft)
  const [lang, setLang] = useState<Lang>(draft.lang)
  const [boxes, setBoxes] = useState<Box[]>(draft.boxes)
  const [at, setAt] = useState(draft.at)
  const box = boxes[at] ?? null

  useEffect(() => saveDraft({ lang, boxes, at }), [lang, boxes, at])

  const change = useCallback((part: Partial<Box>, n = at) => {
    setBoxes((all) => all.map((b, i) => (i === n ? { ...b, ...part } : b)))
  }, [at])

  const goTo = (n: number) => {
    hush()
    setAt(n)
  }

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
              <button type="button" className="tile" aria-label={`Box ${i + 1}`} aria-current={i === at} disabled={i > at && !hasInk(b) && boxes[i - 1]?.step !== 'done'} onClick={() => goTo(i)}>
                {hasInk(b) ? <Still {...drawingOf(b)} /> : <b>{i + 1}</b>}
              </button>
            </li>
          ))}
        </ol>

        {box ? (
          <Bench
            key={at}
            box={box}
            lang={lang}
            title={TITLES[at]!}
            under="Any scribble will do. She holds the crayon."
            next={at === 2 ? 'See the comic' : 'Next box'}
            boardLabel={`Paper for box ${at + 1}. ${box.strokes.length} crayon lines.`}
            onChange={change}
            onNext={() => goTo(at + 1)}
            finished={
              <>
                <h1 id="step">Box {at + 1} is ready.</h1>
                <div className="row">
                  <button type="button" className="button" onClick={() => { const open = boxes.findIndex((b) => b.step !== 'done'); goTo(open < 0 ? 3 : open) }}>Go on <Icon name="next" /></button>
                  <button type="button" className="quiet" onClick={() => change({ step: box.plays === 'silent' ? 'touch' : 'hear' })}>Open this box again</button>
                </div>
              </>
            }
          />
        ) : (
          <Whole
            boxes={boxes}
            lang={lang}
            onChange={change}
            onOpen={goTo}
            onAgain={() => {
              clearDraft()
              setBoxes([emptyBox(), emptyBox(), emptyBox()])
              goTo(0)
            }}
          />
        )}
        {boxes.every((b) => !hasInk(b)) && <p className="other-way">She likes real crayons better? <a href="/paper">Print a sheet and take a photo of it.</a></p>}
      </main>
      <Foot />
    </div>
  )
}

function Still({ strokes, image }: Drawing) {
  const drawing = useMemo(() => ({ strokes, ...(image ? { image } : {}) }), [strokes, image])
  return <Performer tiny drawing={drawing} face={null} playing={null} />
}

type WholeProps = { boxes: Box[]; lang: Lang; onChange(p: Partial<Box>, n: number): void; onOpen(n: number): void; onAgain(): void }

/** The finished comic. Each box waits for the one before it. */
function Whole({ boxes, lang, onChange, onOpen, onAgain }: WholeProps) {
  const { playing, play, stop } = usePlayer()
  const [now, setNow] = useState<number | null>(null)
  const running = useRef(0)
  const drawings = useMemo(() => boxes.map(drawingOf), [boxes])

  const show = async (from = 0, only = false) => {
    const mine = ++running.current
    for (let i = from; i < boxes.length; i++) {
      const sound = soundOf(boxes[i]!)
      setNow(i)
      const whole = sound ? await play(sound).catch(() => false) : (await wait(1400), true)
      if (mine !== running.current) return
      if (!whole || only) break
      await wait(450)
      if (mine !== running.current) return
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
      <GrownUp boxes={boxes} lang={lang} play={play} onChange={onChange} onFix={(n) => { onChange({ step: 'say' }, n); onOpen(n) }} />
    </section>
  )
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function soundOf(b: Box): Promise<Loaded> | null {
  if (b.plays === 'own' && b.own) return loadClip(b.own)
  return b.plays === 'performed' && b.take ? loadClip(b.take.clip) : null
}
