import { useEffect, useRef, useState } from 'react'
import { inEnglishLetters, webLang } from '../../shared/languages.ts'
import { asWritten, newWords } from '../../shared/words.ts'
import { LIMITS, type Lang } from '../../shared/types.ts'
import { api, ApiFail, type Across, type Other } from '../api.ts'
import { loadClip, type Loaded } from '../sound.ts'
import { fill, langName, sayFail, useLang, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Icon } from '../ui/icons.tsx'
import { Marked } from '../ui/Marked.tsx'
import { Differs } from './HearStep.tsx'

/** One box after it was carried over. `chosen` is somebody's own wish to keep the first words, and not our doubt. */
export type Carry = Across & { chosen?: boolean }
/** After somebody has chosen, whatever else was offered stays on offer. */
export function andStill(before: Carry | null | undefined, now: Across, his: string): Carry {
  const { carried, maybe, others = [] } = before ?? {}
  const all = [...(maybe ? [maybe] : []), ...(carried?.guard.passed && carried.guard.by !== 'family' ? [{ line: carried.line }] : []), ...others]
  return { ...now, others: all.filter((o) => o.line !== now.carried.line), chosen: !his }
}
type Props = {
  n: number
  /** What was said, and in which language. */
  said: { line: string; lang: Lang }
  got: Carry
  theirs: Lang
  /** A real recording plays, and these words only stand under it. */
  tape?: boolean
  /** The words are the reader's own, and not a child's. */
  mine?: boolean
  play(s: Promise<Loaded>): Promise<boolean>
  /** The reader's own line for the listener, or nothing to let them hear the first one. It fails with something to say. */
  onHis(his: string): Promise<string | null>
  /** A change that is half made must not be sent off without its other half. */
  onEditing(open: boolean): void
}

/** What the one who looks is asked. Whoever reads only the first language has the way back, and that is a machine's work too. */
export function StillSame({ heading = false }: { heading?: boolean }) {
  const t = useText()
  return (
    <div className="still-same">
      {heading ? <h3 id="looks">{t.sameStill}</h3> : <p><b>{t.sameStill}</b></p>}
      <p className="hint">{t.backToo} {t.dotted}</p>
    </div>
  )
}

/** A person who reads both languages knows better than any translator, so nothing goes out before they have seen it. One who reads only the first sees it read back. */
export function Look({ n, said, got: { carried, unsure, maybe, back, others, chosen }, tape = false, theirs, mine = false, play, onHis, onEditing }: Props) {
  const t = useText()
  const page = useLang()
  const [text, setText] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const [turned, setTurned] = useState(false)
  /** Typed in English letters and turned once. Sent the same way again, it is meant so. */
  const asTyped = useRef('')
  const his = carried.guard.passed ? carried.line : null
  const check = carried.take?.check
  const open = text !== null

  useEffect(() => {
    onEditing(open)
    return () => onEditing(false)
    // Only the opening and the closing count.
  }, [open])

  /** With a good line there is one thing to say about it. What can be done comes after that. */
  const [wrong, setWrong] = useState(false)
  const acts = !his || wrong

  // With a good line in hand, the others stand behind a button. In doubt they are all in sight, and only then read back.
  const [more, setMore] = useState(false)
  const inDoubt = !his && !chosen && !!maybe
  const seen = others.length > 0 && !open && (more || inDoubt)
  const [backs, setBacks] = useState<(string | null)[] | null>(null)
  const unread = seen && !backs
  useEffect(() => {
    if (!unread) return
    let here = true
    api.backs(others.map((o) => o.line), theirs, said.lang, said.line).then((r) => here && setBacks(r.backs), () => here && setBacks([]))
    return () => { here = false }
  }, [unread])

  /** Read back once more, after it had failed. */
  const [late, setLate] = useState<{ of: string; says: string | null } | null>(null)
  const readAgain = async (line: string) => {
    setBusy(true)
    const r = await api.backs([line], theirs, said.lang, said.line).catch(() => null)
    setLate({ of: line, says: r?.backs[0] ?? null })
    setBusy(false)
  }

  const send = async (line: string) => {
    setBusy(true)
    setTurned(false)
    let wrong: string | null = null
    if (inEnglishLetters(line, theirs) && line !== asTyped.current) {
      asTyped.current = line
      try {
        setText((await api.letters(line, theirs)).line)
        setTurned(true)
      } catch (e) {
        wrong = sayFail(e as ApiFail, t)
      }
    } else {
      wrong = await onHis(line)
      if (!wrong) { setText(null); setMore(false) }
    }
    setBusy(false)
    setSay(wrong ?? '')
  }
  /** One translation: his words, what they say in hers, and what we are unsure about. */
  const readBack = (of: string, first?: string | null) => {
    const says = first ?? (late?.of === of ? late.says : null)
    const lang = langName(said.lang, page)
    if (says) return <p className="reads"><small>{fill(t.itSays, { lang })}</small><span lang={webLang(said.lang)}><Marked line={says} words={[]} near={newWords(said.line, says)} /></span></p>
    return <p className="hint">{fill(t.noBack, { lang })} <button type="button" className="link" disabled={busy} onClick={() => void readAgain(of)}>{t.tryAgain}</button></p>
  }
  const doubts = (words?: string[]) => words?.map((word) => <p className="hint unsure" key={word}>{fill(t.unsureOf, { word: asWritten([word], said.line)[0]! })}</p>)
  const offer = ({ line, unsure }: Other, read: boolean, says?: string | null) => (
    <>
      <q lang={webLang(theirs)}>{line}</q>
      {doubts(unsure)}
      {read && readBack(line, says)}
      <button type="button" className="quiet" aria-busy={busy} disabled={busy} onClick={() => void send(line)}>{busy ? t.working : t.thisOne}</button>
    </>
  )
  return (
    <li data-state={his ? 'done' : 'stays'}>
      <b>{fill(t.box, { n })}</b>
      <div className="crosses">
        <p className="crosses-hers" lang={webLang(said.lang)}>{said.line}</p>
        {his ? <q lang={webLang(theirs)}>{his}</q> : <small>{chosen ? t.staysOwn.split(/(?<=[.।])\s+/)[0] : t.staysOwn}</small>}
        {his && tape && <p className="hint">{t.underTape}</p>}
        {his && doubts(unsure)}
        {his && readBack(his, back)}
        {his && check && !check.clean && <p className="hint"><Differs check={check} from={`${check.heard} ${his}`} lang={theirs} /></p>}
        {inDoubt && !open && (
          <div className="maybe">
            <p className="hint">{t.maybeSo}</p>
            {offer(maybe!, true, back)}
          </div>
        )}
        {seen && (
          <div className="maybe" role="group" aria-label={t.otherWays}>
            <p><b>{t.otherWays}</b></p>
            {!inDoubt && <p className="hint">{t.maybeSo}</p>}
            {others.map((o, i) => <div key={o.line}>{offer(o, !!backs, backs?.[i])}</div>)}
          </div>
        )}
        {text === null ? (
          <div className="crosses-do">
            {carried.take && <button type="button" className="quiet" onClick={() => void play(loadClip(carried.take!.clip))}><Icon name="play" /> {t.theVoice}</button>}
            {!acts && <button type="button" className="quiet" disabled={busy} onClick={() => setWrong(true)}>{t.notRight}</button>}
            {acts && others.length > 0 && !seen && <button type="button" className="quiet" disabled={busy} onClick={() => setMore(true)}>{t.otherWays}</button>}
            {acts && <button type="button" className="quiet" autoFocus={wrong} disabled={busy} onClick={() => setText(his ?? maybe?.line ?? '')}>{t.fix}</button>}
            {his && wrong && <button type="button" className="quiet" disabled={busy} onClick={() => void send('')}>{mine ? t.keepMine : t.keepHers}</button>}
          </div>
        ) : (
          <>
            <label className="field">
              <span>{t.hisLine}</span>
              <textarea value={text} rows={2} lang={webLang(theirs)} maxLength={LIMITS.line} autoFocus onChange={(e) => setText(e.target.value)} />
            </label>
            <p className="hint" role="status">{turned ? t.isIt : t.asYouWrite}</p>
            <div className="crosses-do">
              <button type="button" className="button small" aria-busy={busy} disabled={busy || !text.trim()} onClick={() => void send(text.trim())}>{busy ? t.working : t.useWords}</button>
              <button type="button" className="quiet" disabled={busy} onClick={() => { setText(null); setSay(''); setTurned(false) }}>{t.asItWas}</button>
            </div>
          </>
        )}
        {say && <Alert>{say}</Alert>}
      </div>
    </li>
  )
}
