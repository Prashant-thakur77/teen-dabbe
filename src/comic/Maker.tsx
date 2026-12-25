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
import { Ask } from '../ui/Ask.tsx'
import { Brand } from '../ui/Brand.tsx'
import { Icon } from '../ui/icons.tsx'
import { Lamp } from '../ui/Lamp.tsx'
import { PlayAll } from '../ui/PlayAll.tsx'
import { useShow } from '../useShow.ts'
import { Weekly } from '../weekly/Weekly.tsx'
import { carryOn, isGuessed, scenesOf } from './boxes.ts'
import { Strip } from './Strip.tsx'
import { useNews } from './useNews.ts'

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
        {names && <p className="names">{bothNames(names)}</p>}
        {whole ? <Ask of="whole" /> : <h1>{four ? t.fourHere : guessed.length === 0 ? t.waiting : all ? t.allGuessed : t.guessing}</h1>}
        {four && !seen ? (
          <GuessBox key="four" box={four} next={t.seeAll} onNext={() => { setSeen(true); void show.show() }} onGuess={async (f) => { await api.guessComic(id, 4, f, ownerKey); await reload() }} />
        ) : (
          !four && <p className="big">{all && asked.length > 0 ? t.nowFour : t.leaveOpen}</p>
        )}
        {asked.length > 0 && all && <p className="big">{fill(t.heardRight, { n: guessed.filter((b) => b.guess!.right).length, of: asked.length })}</p>}
        <Strip boxes={boxes} names={names} show={show} />
        {whole && (
          <div className="row">
            <PlayAll show={show} />
            <button type="button" className="quiet" onClick={next}>{t.carryOn} <Icon name="next" /></button>
          </div>
        )}
        {all && (!four || seen) && (
          <>
            <KeepFilm key={view.version} scenes={scenesOf(view.boxes)} names={names} />
            <button type="button" className="quiet" onClick={() => print()}><Icon name="print" /> {t.printIt}</button>
            {whole && <Weekly names={names} />}
          </>
        )}
        <div className="row">
          {!whole && <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${id}?look=1${linkTag(view.elderLang, names)}`}>{t.openTheirs}</a>}
          {sure ? (
            <>
              <button type="button" className="button danger" onClick={end}><Icon name="bin" /> {t.deleteYes}</button>
              <button type="button" className="quiet" onClick={() => { setSure(false); setSay('') }}>{t.keepIt}</button>
            </>
          ) : (
            <button type="button" className="quiet" onClick={() => setSure(true)}><Icon name="bin" /> {t.deleteNow}</button>
          )}
        </div>
        {say && <Alert>{say}</Alert>}
        <p className="hint">{fill(t.endsOn, { date: dayIn(page, view.expires) })}</p>
      </main>
      <footer className="foot"><p>{t.aiVoice} {page !== 'en-IN' && !LANGUAGES[page].checkedOn && t.notChecked}</p><Lamp /></footer>
    </div>
  )
}
