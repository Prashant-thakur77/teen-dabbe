import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { LANGS, type Drawing, type Lang } from '../../shared/types.ts'
import { Bench } from '../make/Bench.tsx'
import { clearDraft, drawingOf, emptyBox, hasInk, loadDraft, saveDraft, takeTurn, type About, type Box } from '../make/draft.ts'
import { GrownUp } from '../make/GrownUp.tsx'
import { useAsked } from '../make/useAsked.ts'
import { hersIsShown, showHers } from '../keep.ts'
import { useOnlyTab } from '../onlyTab.ts'
import { hush, loadClip, type Loaded } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { fill, InLanguage, useText } from '../text/index.tsx'
import { Aloud, Ask } from '../ui/Ask.tsx'
import { Brand, Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { PageLang } from '../ui/PageLang.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

/** The page speaks English or her language. A grown-up picks with one button, and a phone set to her language starts in it. */
export function Make() {
  const [lang, setLang] = useState<Lang>(() => {
    takeTurn()
    return loadDraft().lang
  })
  const [hers, setHers] = useState(() => hersIsShown(lang))
  const { mine, takeOver } = useOnlyTab()
  if (mine === null) return null
  return (
    <InLanguage lang={hers ? lang : 'en-IN'}>
      <div className="page make">
        <header className="top">
          <Brand />
          <Speaks lang={lang} hers={hers} onLang={setLang} onHers={(yes) => { setHers(yes); showHers(yes) }} />
        </header>
        {mine ? <Maker lang={lang} /> : <Elsewhere onHere={takeOver} />}
        <Foot />
      </div>
    </InLanguage>
  )
}

type SpeaksProps = { lang: Lang; hers: boolean; onLang(l: Lang): void; onHers(yes: boolean): void }

function Speaks({ lang, hers, onLang, onHers }: SpeaksProps) {
  const t = useText()
  return (
    <div className="speaks">
      <Aloud />
      <PageLang lang={lang} hers={hers} onHers={onHers} />
      <label>
        <span>{t.childSpeaks}</span>
        <select value={lang} onChange={(e) => onLang(e.target.value as Lang)}>
          {LANGS.map((l) => <option key={l} value={l} lang={webLang(l)}>{LANGUAGES[l].own}</option>)}
        </select>
      </label>
    </div>
  )
}

function Elsewhere({ onHere }: { onHere(): void }) {
  const t = useText()
  return (
    <main className="plain">
      <h1>{t.otherTab}</h1>
      <button type="button" className="button" onClick={onHere}>{t.useHere}</button>
    </main>
  )
}

function Maker({ lang }: { lang: Lang }) {
  const t = useText()
  const [draft] = useState(loadDraft)
  const [boxes, setBoxes] = useState<Box[]>(draft.boxes)
  const [at, setAt] = useState(draft.at)
  const [about, setAbout] = useState<About>(draft.about)
  const box = boxes[at] ?? null

  useEffect(() => saveDraft({ lang, boxes, at, about }), [lang, boxes, at, about])
  const know = useCallback((part: About) => setAbout((a) => ({ ...a, ...part })), [])

  const change = useCallback((part: Partial<Box>, n = at) => {
    setBoxes((all) => all.map((b, i) => (i === n ? { ...b, ...part } : b)))
    know({ sent: false })
  }, [at, know])

  // Once she has begun to draw, no question comes in between.
  useAsked(boxes, lang, (n, asked) => setBoxes((all) => all.map((b, i) => (i === n && !hasInk(b) ? { ...b, asked } : b))))

  const goTo = (n: number) => {
    hush()
    setAt(n)
  }
  const goNext = () => {
    // The next bare box starts with the voice of this one.
    if (box && boxes[at + 1] && !hasInk(boxes[at + 1]!)) change({ voice: box.voice }, at + 1)
    goTo(at + 1)
  }

  return (
    <main>
      <ol className="tiles small" aria-label={t.threeBoxes}>
        {boxes.map((b, i) => (
          <li key={i} className={i === at ? 'on' : b.step === 'done' ? 'done' : ''}>
            <button type="button" className="tile" aria-label={fill(t.box, { n: i + 1 })} aria-current={i === at} disabled={i > at && !hasInk(b) && boxes[i - 1]?.step !== 'done'} onClick={() => goTo(i)}>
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
          adult={!!about.back}
          title={TITLES[at]!}
          under={about.back ? t.anyScribble : t.childHolds}
          next={at === 2 ? t.seeComic : t.nextBox}
          boardLabel={`${fill(t.box, { n: at + 1 })}. ${t.crayons}: ${box.strokes.length}`}
          onChange={change}
          onNext={goNext}
          finished={
            <>
              <h1 id="step">{fill(t.boxReady, { n: at + 1 })}</h1>
              <div className="row">
                <button type="button" className="button" onClick={() => { const open = boxes.findIndex((b) => b.step !== 'done'); goTo(open < 0 ? 3 : open) }}>{t.goOn} <Icon name="next" /></button>
                <button type="button" className="quiet" onClick={() => change({ step: box.plays === 'silent' ? 'touch' : 'hear' })}>{t.openAgain}</button>
              </div>
            </>
          }
        />
      ) : (
        <Whole
          boxes={boxes}
          lang={lang}
          about={about}
          onAbout={know}
          onChange={change}
          onOpen={goTo}
          onAgain={() => {
            clearDraft()
            setBoxes([emptyBox(), emptyBox(), emptyBox()])
            // The names stay for the next one. Who speaks is asked again.
            know({ sent: false, back: false })
            goTo(0)
          }}
        />
      )}
      {boxes.every((b) => !hasInk(b)) && <p className="other-way">{t.realCrayons} <a href="/paper">{t.printSheet}</a></p>}
    </main>
  )
}

function Still({ strokes, image }: Drawing) {
  const drawing = useMemo(() => ({ strokes, ...(image ? { image } : {}) }), [strokes, image])
  return <Performer tiny drawing={drawing} face={null} playing={null} />
}

type WholeProps = { boxes: Box[]; lang: Lang; about: About; onAbout(a: About): void; onChange(p: Partial<Box>, n: number): void; onOpen(n: number): void; onAgain(): void }

/** The finished comic. Each box waits for the one before it. */
function Whole({ boxes, lang, about, onAbout, onChange, onOpen, onAgain }: WholeProps) {
  const t = useText()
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
      <Ask of="threeBoxes" id="whole" />
      <div className="strip">
        {boxes.map((b, i) => (
          <figure key={i}>
            <button type="button" className={`paper${now === i ? ' speaking' : ''}`} aria-label={`${t.again}: ${fill(t.box, { n: i + 1 })}`} onClick={() => void show(i, true)}>
              <Performer drawing={drawings[i]!} {...(b.mouth ? { mouth: b.mouth } : {})} face={b.face} playing={now === i ? playing : null} />
            </button>
            {b.plays === 'performed' && b.take && <figcaption><SpokenLine line={b.take.line} lang={b.take.lang} beats={b.take.beats} playing={now === i ? playing : null} /></figcaption>}
          </figure>
        ))}
      </div>
      <div className="row">
        {now === null ? (
          <button type="button" className="button" onClick={() => void show()}><Icon name="play" /> {t.playAll}</button>
        ) : (
          <button type="button" className="button" onClick={() => { running.current++; stop(); setNow(null) }}><Icon name="stop" /> {t.stop}</button>
        )}
        <button type="button" className="quiet" onClick={() => onOpen(0)}>{t.changeBox}</button>
        <button type="button" className="quiet" onClick={onAgain}><Icon name="bin" /> {t.startNew}</button>
      </div>
      <GrownUp boxes={boxes} lang={lang} about={about} onAbout={onAbout} play={play} onChange={onChange} onFix={(n) => { onChange({ step: 'say' }, n); onOpen(n) }} />
    </section>
  )
}

const TITLES = ['first', 'then', 'last'] as const
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function soundOf(b: Box): Promise<Loaded> | null {
  if (b.plays === 'own' && b.own) return loadClip(b.own)
  return b.plays === 'performed' && b.take ? loadClip(b.take.clip) : null
}
