import { useCallback, useEffect, useState } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import type { Carried, Face, StoredBox, View } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { forgetComic, keyOf } from '../keep.ts'
import { Bench } from '../make/Bench.tsx'
import { clearFour, drawingOf, emptyBox, loadFour, saveFour, type Box } from '../make/draft.ts'
import { loadClip } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { fill, InLanguage, sayFail, useText } from '../text/index.tsx'
import { faceWord } from '../ui/faces.tsx'
import { Aloud, Ask } from '../ui/Ask.tsx'
import { Brand } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { GuessBox } from './GuessBox.tsx'

const LOOK_AGAIN = 5000

/** A private comic. Its maker sees the guesses. Anyone else sees what Grandfather sees. */
export function Comic({ id }: { id: string }) {
  const [key] = useState(() => (new URLSearchParams(location.search).get('as') === 'him' ? undefined : keyOf(id)))
  const [view, setView] = useState<View | null>(null)
  const [fail, setFail] = useState<ApiFail | null>(null)

  const load = useCallback(async () => {
    try {
      setView(await api.comic(id, key))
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
        <main className="plain">
          {fail && (
            <>
              <h1>{fail.message}</h1>
              {fail.retry ? <button type="button" className="button" onClick={() => void load()}>Try again</button> : <a className="button" href="/">Meet the king instead</a>}
            </>
          )}
        </main>
      </div>
    )
  }
  if (view.mine) return <InLanguage lang="en-IN"><Hers id={id} ownerKey={key!} view={view} reload={load} /></InLanguage>
  return <InLanguage lang={view.elderLang}><His id={id} view={view} reload={load} /></InLanguage>
}

// ---------- his page ----------

function His({ id, view, reload }: { id: string; view: View; reload(): Promise<void> }) {
  const t = useText()
  const hers = view.boxes.filter((b) => b.by === 'child')
  const firstOpen = hers.findIndex((b) => b.plays === 'performed' && !b.guess)
  const [at, setAt] = useState<number | 'hello' | 'score' | 'draw' | 'sent'>(() => (view.four ? 'sent' : firstOpen < 0 ? 'score' : 'hello'))
  const asked = hers.filter((b) => b.plays === 'performed')
  const right = asked.filter((b) => b.guess?.right).length
  const unchecked = !LANGUAGES[view.elderLang].checkedOn && view.elderLang !== 'en-IN'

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
            <Ask of="hello" />
            <ol className="tiles" aria-hidden="true">
              {hers.map((b) => <li key={b.n} className="done"><span className="tile"><Performer tiny drawing={b.drawing} face={null} playing={null} /></span></li>)}
              <li className="his"><span className="tile"><b>4</b></span></li>
            </ol>
            <button type="button" className="button" onClick={() => setAt(0)}>{t.open} <Icon name="next" /></button>
          </section>
        )}
        {typeof at === 'number' && (
          <GuessBox
            key={at}
            box={hers[at]!}
            whose="her"
            onGuess={(f) => guess(hers[at]!.n, f)}
            next={t.next}
            onNext={() => setAt(at + 1 < hers.length ? at + 1 : 'score')}
          />
        )}
        {at === 'score' && (
          <section className="plain">
            {asked.length > 0 && <h1>{fill(t.score, { n: right, of: asked.length })}</h1>}
            <Ask of="yourTurn" as="p" />
            <button type="button" className="button" onClick={() => setAt('draw')}>{t.draw.replace(/[.।]$/, '')} <Icon name="next" /></button>
          </section>
        )}
        {at === 'draw' && <BoxFour id={id} view={view} onSent={() => { setAt('sent'); void reload() }} />}
        {at === 'sent' && (
          <section className="plain">
            <Ask of="sent" />
            {asked.length > 0 && <p className="big">{fill(t.score, { n: right, of: asked.length })}</p>}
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

function BoxFour({ id, view, onSent }: { id: string; view: View; onSent(): void }) {
  const t = useText()
  const [box, setBox] = useState<Box>(() => loadFour(id, view.elderLang) ?? { ...emptyBox(), voice: 'dost' })
  const [allow, setAllow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const change = useCallback((p: Partial<Box>) => setBox((b) => ({ ...b, ...p })), [])
  const own = box.plays === 'own'
  useEffect(() => saveFour(id, box), [id, box])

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
      adult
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

// ---------- her page ----------

function Hers({ id, ownerKey, view, reload }: { id: string; ownerKey: string; view: View; reload(): Promise<void> }) {
  const { playing, play } = usePlayer()
  const [now, setNow] = useState<number | null>(null)
  const [sure, setSure] = useState(false)
  const [gone, setGone] = useState(false)
  const hers = view.boxes.filter((b) => b.by === 'child')
  const four = view.boxes.find((b) => b.n === 4)
  /** His box has the page to itself until she has seen its answer and pressed on. */
  const [seen, setSeen] = useState(!!four?.guess)
  const [say, setSay] = useState('')
  const asked = hers.filter((b) => b.plays === 'performed')
  const guessed = asked.filter((b) => b.guess)
  const finished = !!four && (!!four.guess || four.plays !== 'performed')

  // Looks again on its own, so nobody has to reload while waiting for him.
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

  if (gone) {
    return (
      <div className="page">
        <header className="top"><Brand /></header>
        <main className="plain"><h1>Deleted.</h1><p className="big">The drawings, the voices and the guesses are gone.</p><a className="button" href="/make">Make another</a></main>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="top"><Brand /></header>
      <main className="whole">
        <h1>{four ? 'Box four is here.' : guessed.length === 0 ? 'Waiting for his first guess.' : guessed.length < asked.length ? 'He is guessing now.' : 'He guessed them all.'}</h1>
        {four && !seen ? (
          <GuessBox key="four" box={four} whose="his" next="See all four" onNext={() => setSeen(true)} onGuess={async (f) => { await api.guessComic(id, 4, f, ownerKey); await reload() }} />
        ) : (
          !four && <p className="big">{guessed.length === asked.length && asked.length > 0 ? 'Now he can draw the last box.' : 'Leave this page open. It looks again by itself.'}</p>
        )}
        {asked.length > 0 && guessed.length === asked.length && <p className="big">He knew her face {guessed.filter((b) => b.guess!.right).length} out of {asked.length} times.</p>}
        <div className="strip four">
          {view.boxes.filter((b) => b.by === 'child' || seen).map((b) => (
            <figure key={b.n}>
              <button
                type="button"
                className={`paper${now === b.n ? ' speaking' : ''}`}
                aria-label={`Play box ${b.n}`}
                onClick={async () => { if (!b.clip) return; setNow(b.n); await play(loadClip(b.clip)); setNow(null) }}
              >
                <Performer drawing={b.drawing} {...(b.mouth ? { mouth: b.mouth } : {})} face={b.truth?.meant ?? null} playing={now === b.n ? playing : null} />
              </button>
              <figcaption>
                {b.truth && <SpokenLine line={b.truth.line} beats={b.truth.beats} playing={now === b.n ? playing : null} />}
                {b.plays !== 'performed' ? (b.plays === 'own' ? 'Plays a real recording.' : 'Silent.') : (
                  <>
                    <b>{b.by === 'child' ? 'She' : 'He'} picked {faceWord(b.truth!.meant)}.</b>{' '}
                    {b.guess ? (b.guess.right ? `${b.by === 'child' ? 'He' : 'She'} heard it.` : `${b.by === 'child' ? 'He' : 'She'} heard ${faceWord(b.guess.face)}.`) : 'Not guessed yet.'}
                  </>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="row">
          <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${id}?as=him`}>Open his page yourself</a>
          {sure ? (
            <>
              <button type="button" className="button danger" onClick={() => void api.endComic(id, ownerKey).then(() => { forgetComic(id); setGone(true) }, (e: ApiFail) => setSay(e.message))}>Yes, delete it for good</button>
              <button type="button" className="quiet" onClick={() => { setSure(false); setSay('') }}>Keep it</button>
            </>
          ) : (
            <button type="button" className="quiet" onClick={() => setSure(true)}><Icon name="bin" /> Delete this comic now</button>
          )}
        </div>
        {say && <p role="alert" className="alert">{say}</p>}
        <p className="hint">It deletes itself on {new Date(view.expires).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}.</p>
      </main>
      <footer className="foot"><p>The voices are AI voices.</p></footer>
    </div>
  )
}
