import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { bothNames, namesIn, nameTag, type Names } from '../../shared/names.ts'
import type { Carried, Face, HiddenBox, StoredBox, View } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import type { Scene } from '../film/film.ts'
import { KeepFilm } from '../film/KeepFilm.tsx'
import { forgetComic, hersIsShown, keepReads, mineOf, readsIn, showHers } from '../keep.ts'
import { Bench } from '../make/Bench.tsx'
import { clearFour, drawingOf, emptyBox, hasInk, loadFour, saveFour, type Box, type Question } from '../make/draft.ts'
import { useQuestion } from '../make/useAsked.ts'
import { loadClip } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { dayIn, fill, InLanguage, sayFail, useLang, useText } from '../text/index.tsx'
import { FaceIcon } from '../ui/faces.tsx'
import { Aloud, Ask } from '../ui/Ask.tsx'
import { Brand } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { PageLang } from '../ui/PageLang.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { GuessBox } from './GuessBox.tsx'

const LOOK_AGAIN = 5000

/** A private comic. Its maker sees the guesses. Anyone else is the one who guesses. */
export function Comic({ id }: { id: string }) {
  const [own] = useState(() => (new URLSearchParams(location.search).get('as') === 'guest' ? undefined : mineOf(id)))
  const [names] = useState(() => namesIn(location.hash) ?? own?.names)
  const [view, setView] = useState<View | null>(null)
  const [fail, setFail] = useState<ApiFail | null>(null)
  const [hers, setHers] = useState(false)
  const key = own?.ownerKey

  const load = useCallback(async () => {
    try {
      const v = await api.comic(id, key)
      if (v.mine) setHers(hersIsShown(v.childLang))
      else keepReads(v.elderLang)
      setView(v)
      setFail(null)
    } catch (e) {
      setFail(e instanceof ApiFail ? e : new ApiFail('server', 'Something broke on our side.', true))
    }
  }, [id, key])
  useEffect(() => void load(), [load])

  if (!view) {
    return (
      <div className="page">
        <header className="top"><Brand /></header>
        <main className="plain">{fail && <InLanguage lang={readsIn()}><NoComic fail={fail} onAgain={() => void load()} /></InLanguage>}</main>
      </div>
    )
  }
  if (view.mine) {
    return (
      <InLanguage lang={hers ? view.childLang : 'en-IN'}>
        <Maker id={id} ownerKey={key!} view={view} names={names} reload={load} switcher={<PageLang lang={view.childLang} hers={hers} onHers={(yes) => { setHers(yes); showHers(yes) }} />} />
      </InLanguage>
    )
  }
  return <InLanguage lang={view.elderLang}><Guest id={id} view={view} names={names} reload={load} /></InLanguage>
}

/** The language is that of the last comic opened here. This one is no longer there to ask. */
function NoComic({ fail, onAgain }: { fail: ApiFail; onAgain(): void }) {
  const t = useText()
  return (
    <>
      <h1>{sayFail(fail, t)}</h1>
      {fail.retry ? <button type="button" className="button" onClick={onAgain}>{t.tryAgain}</button> : <a className="button" href="/make">{t.startNew}</a>}
    </>
  )
}

const Who = ({ names }: { names: Names | undefined }) => (names ? <p className="names">{bothNames(names)}</p> : null)

/** What the film shows: only boxes whose answer this reader has already seen. */
const scenesOf = (boxes: HiddenBox[]) => (): Promise<Scene[]> =>
  Promise.all(boxes.map(async (b) => ({
    drawing: b.drawing, mouth: b.mouth, face: b.truth?.meant ?? null, heard: b.guess?.face,
    line: b.truth?.line ?? b.caption?.line, beats: b.truth?.beats, clip: b.clip && (await loadClip(b.clip)),
  })))

// ---------- the one who guesses ----------

function Guest({ id, view, names, reload }: { id: string; view: View; names: Names | undefined; reload(): Promise<void> }) {
  const t = useText()
  const three = view.boxes.filter((b) => b.by === 'child')
  const firstOpen = three.findIndex((b) => b.plays === 'performed' && !b.guess)
  const [at, setAt] = useState<number | 'hello' | 'score' | 'draw' | 'sent'>(() => (view.four ? 'sent' : firstOpen < 0 ? 'score' : 'hello'))
  const asked = three.filter((b) => b.plays === 'performed')
  const right = asked.filter((b) => b.guess?.right).length
  const unchecked = !LANGUAGES[view.elderLang].checkedOn && view.elderLang !== 'en-IN'

  const [question, setQuestion] = useState<Question>()
  const story = at === 'score' || at === 'draw' ? three.flatMap((b) => {
    const line = b.truth?.line ?? b.caption?.line
    return line ? [{ line, face: b.truth?.meant ?? null }] : []
  }) : null
  useQuestion(story, view.elderLang, true, question?.about, setQuestion)

  const guess = async (n: number, face: Face) => {
    await api.guessComic(id, n, face)
    await reload()
  }

  return (
    <div className="page elder">
      <header className="top"><Brand /></header>
      <main>
        {at === 'hello' && (
          <section className="plain hello">
            <Who names={names} />
            <Ask of="hello" />
            <ol className="tiles" aria-hidden="true">
              {three.map((b) => <li key={b.n} className="done"><span className="tile"><Performer tiny drawing={b.drawing} face={null} playing={null} /></span></li>)}
              <li className="his"><span className="tile"><b>4</b></span></li>
            </ol>
            <button type="button" className="button" onClick={() => setAt(0)}>{t.open} <Icon name="next" /></button>
          </section>
        )}
        {typeof at === 'number' && (
          <GuessBox
            key={at}
            box={three[at]!}
            onGuess={(f) => guess(three[at]!.n, f)}
            next={t.next}
            onNext={() => setAt(at + 1 < three.length ? at + 1 : 'score')}
          />
        )}
        {at === 'score' && (
          <section className="plain">
            {asked.length > 0 && <h1>{fill(t.score, { n: right, of: asked.length })}</h1>}
            <Ask of="yourTurn" as="p" />
            <button type="button" className="button" onClick={() => setAt('draw')}>{t.draw.replace(/[.।]$/, '')} <Icon name="next" /></button>
          </section>
        )}
        {at === 'draw' && <BoxFour id={id} view={view} question={question} onSent={() => { setAt('sent'); void reload() }} />}
        {at === 'sent' && (
          <section className="plain">
            <Ask of="sent" />
            {asked.length > 0 && <p className="big">{fill(t.score, { n: right, of: asked.length })}</p>}
            <a className="button" href={`/make?lang=${view.elderLang}&to=${view.childLang}${view.back ? '' : '&by=elder'}${names ? nameTag({ from: names.to, to: names.from }) : ''}`}>{t.makeBack}</a>
            {view.four && <KeepFilm scenes={scenesOf(view.boxes)} names={names} />}
          </section>
        )}
      </main>
      <footer className="foot">
        <p>{t.aiVoice} {unchecked && t.notChecked}</p>
        <Aloud words />
      </footer>
    </div>
  )
}

function BoxFour({ id, view, question, onSent }: { id: string; view: View; question: Question | undefined; onSent(): void }) {
  const t = useText()
  const [box, setBox] = useState<Box>(() => loadFour(id, view.elderLang) ?? { ...emptyBox(), voice: 'dost' })
  const [allow, setAllow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const change = useCallback((p: Partial<Box>) => setBox((b) => ({ ...b, ...p })), [])
  const own = box.plays === 'own'
  useEffect(() => saveFour(id, box), [id, box])
  useEffect(() => {
    if (question) setBox((b) => (hasInk(b) || b.asked ? b : { ...b, asked: question }))
  }, [question])

  const send = async () => {
    setBusy(true)
    setSay('')
    try {
      let carried: Carried | null = null
      if (box.plays === 'performed' && box.take && box.take.lang !== view.childLang) {
        const { line, lang, face, voice } = box.take
        carried = (await api.carry({ line, lang, face, voice }, view.childLang)).carried
      }
      const four: StoredBox = {
        n: 4, by: 'elder', drawing: drawingOf(box), ...(box.mouth ? { mouth: box.mouth } : {}), plays: box.plays, lang: box.lang ?? view.elderLang,
        ...(box.line ? { line: box.line } : {}), take: box.plays === 'performed' ? box.take : null, carried, own: own ? box.own : null,
      }
      await api.sendFour(id, four, allow)
      clearFour()
      onSent()
    } catch (e) {
      setSay(sayFail(e instanceof ApiFail ? e : { code: 'server', message: t.broke }, t))
      setBusy(false)
    }
  }

  return (
    <Bench
      box={box}
      lang={view.elderLang}
      // A comic a grandparent made back is opened by a child, whose voice needs a parent's yes.
      adult={!view.back}
      title="draw"
      under={t.anyScribble}
      next={t.next}
      boardLabel={`${t.draw} ${box.strokes.length}`}
      onChange={change}
      onNext={() => {}}
      finished={
        <>
          <h1 id="step">{box.take ? fill(t.saidIt, { name: t.voices[box.voice] }) : t.yourTurn}</h1>
          {box.line && <blockquote className="line"><p lang={webLang(box.lang ?? view.elderLang)}>{box.line}</p>{box.face && <p className="second">{t.faces[box.face]}</p>}</blockquote>}
          {own && <label className="tick"><input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} /> <span>{t.ownTick}</span></label>}
          <div className="row">
            <button type="button" className="button" disabled={busy || (own && !allow)} onClick={() => void send()}>{busy ? t.sending : t.send} {!busy && <Icon name="next" />}</button>
            {!busy && <button type="button" className="quiet" onClick={() => change({ step: box.plays === 'silent' ? 'draw' : 'hear' })}>{t.fix}</button>}
          </div>
          {say && <p role="alert" className="alert">{say}</p>}
        </>
      }
    />
  )
}

// ---------- the one who made it ----------

type MakerProps = { id: string; ownerKey: string; view: View; names: Names | undefined; reload(): Promise<void>; switcher: ReactNode }

function Maker({ id, ownerKey, view, names, reload, switcher }: MakerProps) {
  const t = useText()
  const page = useLang()
  const { playing, play } = usePlayer()
  const [now, setNow] = useState<number | null>(null)
  const [sure, setSure] = useState(false)
  const [gone, setGone] = useState(false)
  const three = view.boxes.filter((b) => b.by === 'child')
  const four = view.boxes.find((b) => b.n === 4)
  /** Box four has the page to itself until its answer was seen and somebody pressed on. */
  const [seen, setSeen] = useState(!!four?.guess)
  const [say, setSay] = useState('')
  const asked = three.filter((b) => b.plays === 'performed')
  const guessed = asked.filter((b) => b.guess)
  const all = guessed.length === asked.length
  const finished = !!four && (!!four.guess || four.plays !== 'performed')

  // Looks again on its own, so nobody has to reload while waiting.
  useEffect(() => {
    if (finished || gone) return
    const timer = setInterval(() => {
      if (document.hidden) return
      api.comicState(id).then((s) => {
        if (s.version !== view.version) void reload()
      }, () => {})
    }, LOOK_AGAIN)
    return () => clearInterval(timer)
  }, [id, reload, finished, gone, view.version])

  const show = async (b: HiddenBox) => {
    if (!b.clip) return
    setNow(b.n)
    await play(loadClip(b.clip))
    setNow(null)
  }

  if (gone) {
    return (
      <div className="page">
        <header className="top"><Brand /></header>
        <main className="plain"><h1>{t.deleted}</h1><p className="big">{t.deletedAll}</p><a className="button" href="/make">{t.makeAnother}</a></main>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="top"><Brand /><div className="speaks">{switcher}</div></header>
      <main className="whole finished">
        <Who names={names} />
        <h1>{four ? t.fourHere : guessed.length === 0 ? t.waiting : all ? t.allGuessed : t.guessing}</h1>
        {four && !seen ? (
          <GuessBox key="four" box={four} next={t.seeAll} onNext={() => setSeen(true)} onGuess={async (f) => { await api.guessComic(id, 4, f, ownerKey); await reload() }} />
        ) : (
          !four && <p className="big">{all && asked.length > 0 ? t.nowFour : t.leaveOpen}</p>
        )}
        {asked.length > 0 && all && <p className="big">{fill(t.heardRight, { n: guessed.filter((b) => b.guess!.right).length, of: asked.length })}</p>}
        <div className="strip four">
          {view.boxes.filter((b) => b.by === 'child' || seen).map((b) => (
            <figure key={b.n}>
              <button type="button" className={`paper${now === b.n ? ' speaking' : ''}`} aria-label={`${t.again}: ${fill(t.box, { n: b.n })}`} onClick={() => void show(b)}>
                <Performer drawing={b.drawing} {...(b.mouth ? { mouth: b.mouth } : {})} face={b.truth?.meant ?? null} playing={now === b.n ? playing : null} />
              </button>
              <figcaption>
                {b.truth && <SpokenLine line={b.truth.line} beats={b.truth.beats} playing={now === b.n ? playing : null} />}
                {b.plays === 'performed' ? <TwoFaces box={b} names={names && (b.by === 'child' ? names : { from: names.to, to: names.from })} /> : b.plays === 'own' ? t.ownVoice : t.silent}
              </figcaption>
            </figure>
          ))}
        </div>
        {all && (!four || seen) && (
          <>
            <KeepFilm key={view.version} scenes={scenesOf(view.boxes)} names={names} />
            <button type="button" className="quiet" onClick={() => print()}><Icon name="print" /> {t.printIt}</button>
          </>
        )}
        <div className="row">
          <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${id}?as=guest${nameTag(names)}`}>{t.openTheirs}</a>
          {sure ? (
            <>
              <button type="button" className="button danger" onClick={() => void api.endComic(id, ownerKey).then(() => { forgetComic(id); setGone(true) }, (e: ApiFail) => setSay(sayFail(e, t)))}>{t.deleteYes}</button>
              <button type="button" className="quiet" onClick={() => { setSure(false); setSay('') }}>{t.keepIt}</button>
            </>
          ) : (
            <button type="button" className="quiet" onClick={() => setSure(true)}><Icon name="bin" /> {t.deleteNow}</button>
          )}
        </div>
        {say && <p role="alert" className="alert">{say}</p>}
        <p className="hint">{fill(t.endsOn, { date: dayIn(page, view.expires) })}</p>
      </main>
      <footer className="foot"><p>{t.aiVoice} {page !== 'en-IN' && !LANGUAGES[page].checkedOn && t.notChecked}</p></footer>
    </div>
  )
}

/** The face that was picked, and the face that was heard. */
function TwoFaces({ box, names }: { box: HiddenBox; names: Names | undefined }) {
  const t = useText()
  const rows = [[t.picked, names?.from, box.truth!.meant], [t.heardAs, names?.to, box.guess?.face]] as const
  return (
    <dl className="two-faces">
      {rows.map(([did, name, face]) => (
        <div key={did}>
          <dt>{name ? <>{name}<span className="unseen">: {did}</span></> : did}</dt>
          <dd>{face ? <><FaceIcon face={face} /> {t.faces[face]}</> : t.notYet}</dd>
        </div>
      ))}
    </dl>
  )
}
