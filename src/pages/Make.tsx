import { useCallback, useEffect, useMemo, useState } from 'react'
import { actorsIn } from '../../shared/figures.ts'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { LANGS, type Drawing, type Face, type Lang } from '../../shared/types.ts'
import { Bench } from '../make/Bench.tsx'
import { clearDraft, drawingOf, emptyBox, feltIn, hasInk, loadDraft, saveDraft, type About, type Box } from '../make/draft.ts'
import { GrownUp } from '../make/GrownUp.tsx'
import { Ready, type Made } from '../make/Ready.tsx'
import { useAsked } from '../make/useAsked.ts'
import { useSteps } from '../make/useSteps.ts'
import { hersIsShown, showHers } from '../keep.ts'
import { useOnlyTab } from '../onlyTab.ts'
import { hush, loadClip, type Loaded } from '../sound.ts'
import { Felt } from '../stage/Felt.tsx'
import { fill, InLanguage, useText } from '../text/index.tsx'
import { Aloud, Ask } from '../ui/Ask.tsx'
import { Brand } from '../ui/Brand.tsx'
import { Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { PageLang } from '../ui/PageLang.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { PlayAll } from '../ui/PlayAll.tsx'
import { Burst, Stamp } from '../ui/Reveal.tsx'
import { useShow } from '../useShow.ts'
import { useTop } from '../useTop.ts'

/** The page speaks English or her language. A grown-up picks with one button, and a phone set to her language starts in it. */
export function Make() {
  const [lang, setLang] = useState<Lang>(() => loadDraft().lang)
  const [hers, setHers] = useState(() => hersIsShown(lang))
  const { mine, takeOver } = useOnlyTab()
  /** Drawn already: from here on the language of her words can be changed in the bar. */
  const [talks, setTalks] = useState<Talks>(null)
  if (mine === null) return null
  return (
    <InLanguage lang={hers ? lang : 'en-IN'}>
      <div className="page make">
        <header className="top">
          <Brand />
          <div className="speaks">
            {talks && WIDE() && <Speaks who={talks} lang={lang} onLang={setLang} />}
            <Aloud />
            <PageLang lang={lang} hers={hers} onHers={(yes) => { setHers(yes); showHers(yes) }} />
          </div>
        </header>
        {mine ? <Maker lang={lang} onLang={setLang} onTalks={setTalks} /> : <Elsewhere onHere={takeOver} />}
        <Foot />
      </div>
    </InLanguage>
  )
}

/** Whose words the page is waiting for: a child's, or those of a grandparent who makes one back. */
type Talks = 'child' | 'maker' | null

/** Wide enough for one more choice in the bar. */
const WIDE = () => matchMedia('(min-width: 1100px)').matches

/** Asked where the first words are about to be said, so it is never taken for the language of the page. */
function Speaks({ who, lang, onLang }: { who: Talks; lang: Lang; onLang(l: Lang): void }) {
  const t = useText()
  return (
    <label className="speaks">
      <span>{who === 'maker' ? t.iSpeak : t.childSpeaks}</span>
      <select value={lang} onChange={(e) => onLang(e.target.value as Lang)}>
        {LANGS.map((l) => <option key={l} value={l} lang={webLang(l)}>{LANGUAGES[l].own}</option>)}
      </select>
    </label>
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

function Maker({ lang, onLang, onTalks }: { lang: Lang; onLang(l: Lang): void; onTalks(who: Talks): void }) {
  const t = useText()
  const [draft] = useState(loadDraft)
  const [boxes, setBoxes] = useState<Box[]>(draft.boxes)
  const [at, setAt] = useState(draft.at)
  const [about, setAbout] = useState<About>(draft.about)
  /** The comic that "Start a new comic" put away, until this page is left. */
  const [old, setOld] = useState<{ boxes: Box[]; about: About } | null>(null)
  /** The link that was just made. Whoever opens a box again leaves it. */
  const [made, setMade] = useState<Made | null>(null)
  const box = boxes[at] ?? null
  const who: Talks = about.back ? 'maker' : 'child'
  const talks = !!box && box.step !== 'draw'
  useTop(at)
  useEffect(() => onTalks(talks ? who : null), [talks, who, onTalks])

  useEffect(() => saveDraft({ lang, boxes, at, about }), [lang, boxes, at, about])
  const know = useCallback((part: About) => setAbout((a) => ({ ...a, ...part })), [])

  const change = useCallback((part: Partial<Box>, n = at) => {
    setBoxes((all) => all.map((b, i) => (i === n ? { ...b, ...part } : b)))
    know({ sent: false })
  }, [at, know])

  // Once she has begun to draw, no question comes in between.
  useAsked(boxes, about.before?.lines ?? [], lang, (n, asked) => setBoxes((all) => all.map((b, i) => (i === n && !hasInk(b) ? { ...b, asked } : b))))

  const cast = useMemo(
    () => actorsIn([...(about.before?.cast ?? []), ...boxes.slice(0, at).map((b) => ({ drawing: drawingOf(b), mouth: b.mouth, voice: b.voice }))]),
    [about.before, boxes, at],
  )

  const goTo = (n: number) => {
    hush()
    setMade(null)
    setAt(n)
  }
  // The page with the link stands behind the whole comic. It is not opened again by the button: a link is made once.
  useSteps(made ? boxes.length + 1 : at, box?.step ?? null, ({ box: n, step }) => {
    if (step) return change({ step, ...(step === 'draw' ? { mouth: undefined } : {}) })
    if (n <= boxes.length) goTo(n)
  })
  const startAgain = () => {
    clearDraft()
    setOld({ boxes, about })
    setBoxes([emptyBox(), emptyBox(), emptyBox()])
    // The names stay for the next one. Who speaks is asked again.
    setAbout(({ to, names }) => ({ ...(to ? { to } : {}), ...(names ? { names } : {}) }))
    goTo(0)
  }
  const goNext = () => {
    // The next bare box starts with the voice of this one.
    if (box && boxes[at + 1] && !hasInk(boxes[at + 1]!)) change({ voice: box.voice }, at + 1)
    goTo(at + 1)
  }

  return (
    <main>
      {old && at === 0 && box?.step === 'draw' && (
        <button type="button" className="quiet put-away" aria-label={`${t.undo}. ${t.threeBoxes}`} disabled={hasInk(box)} onClick={() => { setBoxes(old.boxes); setAbout(old.about); setOld(null); goTo(3) }}>
          <Icon name="undo" /> {t.undo}
          {old.boxes.map((b, i) => <span key={i} className="tile" aria-hidden="true">{hasInk(b) && <Still {...drawingOf(b)} mouth={b.mouth} face={feltIn(b)} />}</span>)}
        </button>
      )}
      {box ? (
        <Bench
          boxes={<Boxes boxes={boxes} at={at} was={about.before?.last} onOpen={goTo} />}
          key={at}
          box={box}
          lang={lang}
          adult={!!about.back}
          title={at === 0 && about.before ? 'then' : TITLES[at]!}
          under={about.back ? t.anyScribble : t.childHolds}
          cast={cast}
          speaks={talks && WIDE() ? null : <Speaks who={who} lang={lang} onLang={onLang} />}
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
      ) : made ? (
        <Ready {...made} boxes={boxes} onChange={() => goTo(0)} onAgain={startAgain} />
      ) : (
        <Whole
          boxes={boxes}
          lang={lang}
          about={about}
          onAbout={know}
          onChange={change}
          onOpen={goTo}
          onMade={(m) => { hush(); setMade(m) }}
          onAgain={startAgain}
        />
      )}
      {boxes.every((b) => !hasInk(b)) && <p className="other-way">{t.realCrayons} <a href="/paper">{t.printSheet}</a></p>}
    </main>
  )
}

/** Three small boxes. The one she works on is open and shows her drawing as it grows. Those to come are still shut. */
function Boxes({ boxes, at, was, onOpen }: { boxes: Box[]; at: number; was: Drawing | undefined; onOpen(n: number): void }) {
  const t = useText()
  return (
    <ol className="tiles three" aria-label={t.threeBoxes}>
      {was && <li className="was" aria-hidden="true"><span className="tile"><Still {...was} /></span></li>}
      {boxes.map((b, i) => (
        <li key={i} className={i === at ? 'on' : b.step === 'done' ? 'done' : ''}>
          <button type="button" className="tile" aria-label={fill(t.box, { n: i + 1 })} aria-current={i === at} disabled={i > at && !hasInk(b) && boxes[i - 1]?.step !== 'done'} onClick={() => onOpen(i)}>
            <Burst face={feltIn(b)} mouth={b.mouth} />
            {hasInk(b) && <Still {...drawingOf(b)} mouth={b.mouth} face={feltIn(b)} />}
            <Stamp face={feltIn(b)} />
            <span className="shut" aria-hidden="true"><b>{i + 1}</b></span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function Still({ strokes, image, mouth, face = null }: Drawing & { mouth?: Box['mouth']; face?: Face | null }) {
  const drawing = useMemo(() => ({ strokes, ...(image ? { image } : {}) }), [strokes, image])
  return <Felt tiny={!matchMedia('(min-width: 901px)').matches} drawing={drawing} mouth={mouth} face={face} playing={null} />
}

type WholeProps = { boxes: Box[]; lang: Lang; about: About; onAbout(a: About): void; onChange(p: Partial<Box>, n: number): void; onOpen(n: number): void; onMade(m: Made): void; onAgain(): void }

/** The finished comic. Each box waits for the one before it. */
function Whole({ boxes, lang, about, onAbout, onChange, onOpen, onMade, onAgain }: WholeProps) {
  const t = useText()
  const all = useShow(() => boxes.map(soundOf))
  const { now, playing, play, show, ends } = all
  const drawings = useMemo(() => boxes.map(drawingOf), [boxes])

  return (
    <section className="whole" aria-labelledby="whole">
      <Ask of="threeBoxes" id="whole" />
      <div key={ends} className={`strip${ends ? ' bow' : ''}`}>
        {boxes.map((b, i) => (
          <figure key={i}>
            <button type="button" className={`paper${now === i ? ' speaking' : ''}`} aria-label={`${t.again}: ${fill(t.box, { n: i + 1 })}`} onClick={() => void show(i, true)}>
              <Burst face={feltIn(b)} mouth={b.mouth} />
              <Felt atOnce drawing={drawings[i]!} mouth={b.mouth} face={feltIn(b)} playing={now === i ? playing : null} />
              <Stamp face={feltIn(b)} />
            </button>
            {b.plays === 'performed' && b.take && <figcaption {...(b.face ? { className: `as-${b.face}` } : {})}><SpokenLine line={b.take.line} lang={b.take.lang} beats={b.take.beats} playing={now === i ? playing : null} /></figcaption>}
          </figure>
        ))}
      </div>
      <div className="whole-plays">
        <PlayAll show={all} />
        <div className="row">
          {about.link && <a className="quiet" href={`/c/${about.link}`}>{t.waitHere}</a>}
          <button type="button" className="quiet" onClick={() => onOpen(0)}>{t.changeBox}</button>
          <button type="button" className="quiet" onClick={onAgain}><Icon name="bin" /> {t.startNew}</button>
        </div>
      </div>
      <GrownUp boxes={boxes} lang={lang} about={about} onAbout={onAbout} play={play} onChange={onChange} onMade={onMade} onFix={(n) => { onChange({ step: 'say' }, n); onOpen(n) }} />
    </section>
  )
}

const TITLES = ['first', 'then', 'last'] as const

function soundOf(b: Box): Promise<Loaded> | null {
  if (b.plays === 'own' && b.own) return loadClip(b.own)
  return b.plays === 'performed' && b.take ? loadClip(b.take.clip) : null
}
