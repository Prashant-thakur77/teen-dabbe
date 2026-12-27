import { useEffect, useState } from 'react'
import { LANGUAGES } from '../../shared/languages.ts'
import { bothNames, type Names } from '../../shared/names.ts'
import type { Face, HiddenBox, Lang, View } from '../../shared/types.ts'
import { api } from '../api.ts'
import { KeepFilm } from '../film/KeepFilm.tsx'
import { doneHere, dropDone, keepDone, showHers, stepDone } from '../keep.ts'
import { startNext, type Question } from '../make/draft.ts'
import { useQuestion } from '../make/useAsked.ts'
import { GuessBox } from '../pages/GuessBox.tsx'
import { loadClip } from '../sound.ts'
import { Aside, fill, useText } from '../text/index.tsx'
import { Aloud, Ask } from '../ui/Ask.tsx'
import { Brand } from '../ui/Brand.tsx'
import { Icon } from '../ui/icons.tsx'
import { Lamp } from '../ui/Lamp.tsx'
import { useShow } from '../useShow.ts'
import { useTop } from '../useTop.ts'
import { lessMotion } from '../ui/motion.ts'
import { Stickers } from '../stickers/Stickers.tsx'
import { Weekly } from '../weekly/Weekly.tsx'
import { BoxFour } from './BoxFour.tsx'
import { carryOn, isGuessed, linesOf, scenesOf } from './boxes.ts'
import { Ending } from './Ending.tsx'
import { Envelope, UNFOLD } from './Envelope.tsx'
import { Sent } from './Sent.tsx'
import { useNews } from './useNews.ts'

type Props = {
  id: string
  view: View
  names: Names | undefined
  /** The maker looks at this page before it is sent, and reads this language. Nothing is kept, and there is no box four. */
  look: Lang | null
  reload(): Promise<void>
}

/** The one who guesses: three hidden boxes, the count, and a box of their own. */
export function Guest({ id, view, names, look, reload }: Props) {
  const t = useText()
  const [tried, setTried] = useState<Partial<Record<number, Face>>>({})
  /** What was tapped here for a box that had been guessed before. In a second tab it still looks open. */
  const [late, setLate] = useState<Partial<Record<number, Face>>>({})
  const boxes = look ? view.boxes.map((b) => pretend(b, tried[b.n])) : view.boxes
  const three = boxes.filter((b) => b.by === 'child')
  const four = boxes.find((b) => b.n === 4)
  const asked = three.filter((b) => b.plays === 'performed')
  const firstOpen = three.findIndex((b) => !isGuessed(b))
  /** Somebody else may have opened the same link. Their guesses are not "yours". */
  const yours = !!look || asked.every((b) => !b.guess || doneHere(id, b.n))
  const begun = asked.some((b) => b.guess && doneHere(id, b.n))
  const [at, setAt] = useState<number | 'hello' | 'score' | 'draw' | 'sent'>(() =>
    four ? 'sent' : !begun ? 'hello' : firstOpen < 0 ? 'score' : firstOpen)
  useTop(at)
  const [opening, setOpening] = useState(false)
  const unfold = () => (lessMotion() ? setAt(0) : setOpening(true))
  useEffect(() => {
    if (!opening) return
    const timer = setTimeout(() => { setOpening(false); setAt(0) }, UNFOLD)
    return () => clearTimeout(timer)
  }, [opening])
  const whole = isGuessed(four)
  useNews(id, view.version, at === 'sent' && !whole && !look, reload)
  const show = useShow(() => boxes.map((b) => b.clip && loadClip(b.clip)))
  const unchecked = !LANGUAGES[view.elderLang].checkedOn && view.elderLang !== 'en-IN'

  const [question, setQuestion] = useState<Question>()
  useQuestion(!look && (at === 'score' || at === 'draw') ? linesOf(three) : null, view.elderLang, true, question?.about, setQuestion)

  const guess = async (n: number, face: Face) => {
    if (look) return setTried((all) => ({ ...all, [n]: face }))
    // The server may have got an earlier try whose answer was lost. Then the guess that stands is ours.
    const again = doneHere(id, n)
    keepDone(id, n)
    const { first } = await api.guessComic(id, n, face)
    if (!first) {
      setLate((all) => ({ ...all, [n]: face }))
      if (!again) dropDone(id, n)
    }
    await reload()
  }
  /** The same two people, the other way round, and the story goes on. */
  const next = () => {
    startNext(view.elderLang, { to: view.childLang, back: !view.back, ...(names ? { names: { from: names.to, to: names.from } } : {}), ...carryOn(id, boxes) })
    showHers(true)
    location.assign('/make')
  }

  const film = four && (four.truth || four.plays !== 'performed') && <KeepFilm key={view.version} scenes={scenesOf(boxes)} names={names} />
  const count = asked.length > 0 && fill(yours ? t.score : t.heardRight, { n: asked.filter((b) => b.guess?.right).length, of: asked.length })
  return (
    <div className="page elder">
      <header className="top"><Brand /><Aloud /></header>
      <main>
        {look && <Aside lang={look}><OnlyLook /></Aside>}
        {at === 'hello' && (
          <section className={`plain hello${opening ? ' opening' : ''}`}>
            {names && <p className="unseen">{bothNames(names)}</p>}
            <Envelope boxes={three} names={names} move={opening ? 'opening' : undefined} onOpen={unfold} />
            {!opening && <Ask of="hello" />}
            {!opening && <button type="button" className="button" onClick={unfold}>{t.open} <Icon name="next" /></button>}
          </section>
        )}
        {typeof at === 'number' && (
          <GuessBox
            key={at}
            box={three[at]!}
            family={view.childLang}
            elsewhere={!look && !!three[at]!.guess && (!doneHere(id, three[at]!.n) || (late[three[at]!.n] ?? three[at]!.guess!.face) !== three[at]!.guess!.face)}
            onGuess={(f) => guess(three[at]!.n, f)}
            next={t.next}
            onNext={() => setAt(at + 1 < three.length ? at + 1 : 'score')}
          />
        )}
        {at === 'score' && (
          <section className="plain">
            {count && <h1>{count}</h1>}
            {!look && <Ask of="yourTurn" as="p" />}
            {look
              ? <Aside lang={look}><BackToMine id={id} /></Aside>
              : <button type="button" className="button" onClick={() => setAt('draw')}>{t.draw.replace(/[.।]$/, '')} <Icon name="next" /></button>}
          </section>
        )}
        {at === 'draw' && <BoxFour id={id} view={view} question={question} onSent={(mine) => { if (mine) { keepDone(id, 'four'); stepDone(2) } setAt('sent'); void reload() }} />}
        {at === 'sent' && (
          whole ? (
            <Ending boxes={boxes} names={names} show={show} count={count} keep={<>{film}<Stickers boxes={boxes} />{!look && <Weekly names={names} />}</>}>
              <button type="button" className="quiet" onClick={next}>{t.makeBack} <Icon name="next" /></button>
            </Ending>
          ) : (
            <Sent boxes={boxes} four={four} mine={!four || doneHere(id, 'four')} count={count}>
              <button type="button" className="button" onClick={next}>{t.makeBack} <Icon name="next" /></button>
              {film}
            </Sent>
          )
        )}
      </main>
      <footer className="foot">
        <p>{t.aiVoice} {/* Said in full where he comes in and where he leaves. In between he has a face to find. */}{unchecked && !(typeof at === 'number' && at > 0) && at !== 'score' && at !== 'draw' && t.notChecked}</p>
        <Lamp />
      </footer>
    </div>
  )
}

function OnlyLook() {
  const t = useText()
  return <p className="look" role="note">{t.onlyLook}</p>
}
function BackToMine({ id }: { id: string }) {
  const t = useText()
  return <a className="button" href={`/c/${id}`}>{t.waitHere} <Icon name="next" /></a>
}

/** For the maker's look: the answer waits until a face was tried. */
function pretend({ truth, guess: _, ...box }: HiddenBox, face: Face | undefined): HiddenBox {
  return face && truth ? { ...box, truth, guess: { face, right: truth.meant === face } } : box
}
