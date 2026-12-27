import { useState, type ReactNode } from 'react'
import { LANGUAGES } from '../../shared/languages.ts'
import { bothNames, linkTag, type Names } from '../../shared/names.ts'
import type { View } from '../../shared/types.ts'
import { api, type ApiFail } from '../api.ts'
import { KeepFilm } from '../film/KeepFilm.tsx'
import { forgetComic } from '../keep.ts'
import { clearDraftOf, startNext } from '../make/draft.ts'
import { GuessBox } from '../pages/GuessBox.tsx'
import { loadClip } from '../sound.ts'
import { dayIn, fill, sayFail, useLang, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Brand } from '../ui/Brand.tsx'
import { Icon } from '../ui/icons.tsx'
import { Lamp } from '../ui/Lamp.tsx'
import { useShow } from '../useShow.ts'
import { Stickers } from '../stickers/Stickers.tsx'
import { Weekly } from '../weekly/Weekly.tsx'
import { carryOn, isGuessed, scenesOf } from './boxes.ts'
import { Ending } from './Ending.tsx'
import { Envelope } from './Envelope.tsx'
import { Strip } from './Strip.tsx'
import { useNews } from './useNews.ts'
import './waits.css'

type Props = { id: string; ownerKey: string; view: View; names: Names | undefined; reload(): Promise<void>; switcher: ReactNode }

/** The one who made it: waits for the guesses, guesses box four, and then sees the comic whole. */
export function Maker({ id, ownerKey, view, names, reload, switcher }: Props) {
  const t = useText()
  const page = useLang()
  const [sure, setSure] = useState(false)
  const [gone, setGone] = useState(false)
  const [say, setSay] = useState('')
  const three = view.boxes.filter((b) => b.by === 'child')
  const four = view.boxes.find((b) => b.n === 4)
  /** Box four has the page to itself until its answer was seen and somebody pressed on. */
  const [seen, setSeen] = useState(!!four?.guess)
  const asked = three.filter((b) => b.plays === 'performed')
  const guessed = asked.filter((b) => b.guess)
  const all = guessed.length === asked.length
  const whole = !!four && seen
  useNews(id, view.version, !isGuessed(four) && !gone, reload)
  const boxes = view.boxes.filter((b) => b.by === 'child' || seen)
  const show = useShow(() => view.boxes.map((b) => b.clip && loadClip(b.clip)))

  const next = () => {
    startNext(view.childLang, { to: view.elderLang, back: view.back, ...(names ? { names } : {}), ...carryOn(id, view.boxes) })
    location.assign('/make')
  }
  const end = () => void api.endComic(id, ownerKey).then(() => {
    forgetComic(id)
    clearDraftOf(id)
    setGone(true)
  }, (e: ApiFail) => setSay(sayFail(e, t)))

  const count = asked.length > 0 && all && fill(t.heardRight, { n: guessed.filter((b) => b.guess!.right).length, of: asked.length })
  const film = <KeepFilm key={view.version} scenes={scenesOf(view.boxes)} names={names} />
  const paper = <button type="button" className="quiet" onClick={() => print()}><Icon name="print" /> {t.printIt}</button>
  const ends = fill(t.endsOn, { date: dayIn(page, view.expires) })
  const remove = (
    <>
      <button type="button" className="button danger" onClick={end}><Icon name="bin" /> {t.deleteYes}</button>
      <button type="button" className="quiet" onClick={() => { setSure(false); setSay('') }}>{t.keepIt}</button>
    </>
  )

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
        {whole ? (
          <Ending boxes={boxes} names={names} show={show} count={count} keep={<>{film}{paper}<Stickers boxes={boxes} /><Weekly names={names} /><p className="ends hint">{ends} {!sure && <button type="button" className="words" onClick={() => setSure(true)}>{t.deleteNow}</button>}</p>{sure && <div className="row">{remove}</div>}</>}>
            <button type="button" className="quiet" onClick={next}>{t.carryOn} <Icon name="next" /></button>
          </Ending>
        ) : <>
        <div className="waits">
          {!four && !guessed.length && <Envelope boxes={three} names={names} />}
          <div>
            {names && <p className="names">{bothNames(names)}</p>}
            <h1>{four ? t.fourHere : asked.length === 0 ? t.nowFour : guessed.length === 0 ? t.waiting : all ? t.allGuessed : t.guessing}</h1>
            {!four && <p className="big">{all && asked.length > 0 ? t.nowFour : t.leaveOpen}</p>}
            {count && <p className="big">{count}</p>}
          </div>
        </div>
        {four && !seen && (
          <GuessBox key="four" box={four} family={view.childLang} next={t.seeAll} onNext={() => { setSeen(true); void show.show() }} onGuess={async (f) => { await api.guessComic(id, 4, f, ownerKey); await reload() }} />
        )}
        <Strip boxes={boxes} names={names} show={show} coming={!four} />
        {all && !four && <>{film}{paper}<Stickers boxes={boxes} /></>}
        <div className="row">
          <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${id}?look=1${linkTag(view.elderLang, names)}`}>{t.openTheirs}</a>
          {sure ? remove : <button type="button" className="words" onClick={() => setSure(true)}><Icon name="bin" /> {t.deleteNow}</button>}
        </div>
        <p className="hint">{ends}</p>
        </>}
        {say && <Alert>{say}</Alert>}
      </main>
      <footer className="foot"><p>{t.aiVoice} {page !== 'en-IN' && !LANGUAGES[page].checkedOn && t.notChecked}</p><Lamp /></footer>
    </div>
  )
}
