import { useEffect, useRef, useState } from 'react'
import { inEnglishLetters, webLang } from '../../shared/languages.ts'
import { LIMITS, type Lang, type Take } from '../../shared/types.ts'
import { api, ApiFail, type Across } from '../api.ts'
import { loadClip, type Loaded } from '../sound.ts'
import { fill, langName, sayFail, useLang, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Icon } from '../ui/icons.tsx'
import { Differs } from './HearStep.tsx'

/** One box after it was carried over. `chosen` is somebody's own wish to keep the first words, and not our doubt. */
export type Carry = Across & { chosen?: boolean }
type Props = {
  n: number
  take: Take
  got: Carry
  theirs: Lang
  /** The words are the reader's own, and not a child's. */
  mine?: boolean
  play(s: Promise<Loaded>): Promise<boolean>
  /** The reader's own line for the listener, or nothing to let them hear the first one. It fails with something to say. */
  onHis(his: string): Promise<string | null>
  /** A change that is half made must not be sent off without its other half. */
  onEditing(open: boolean): void
}

/** A person who reads both languages knows better than any translator, so nothing goes out before they have seen it. One who reads only the first sees it read back. */
export function Look({ n, take, got: { carried, maybe, back, chosen }, theirs, mine = false, play, onHis, onEditing }: Props) {
  const t = useText()
  const page = useLang()
  const [text, setText] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const [turned, setTurned] = useState(false)
  /** Typed in English letters and turned once. Sent the same way again, it is meant so. */
  const asTyped = useRef('')
  const his = carried.take ? carried.line : null
  const check = carried.take?.check
  const open = text !== null

  useEffect(() => {
    onEditing(open)
    return () => onEditing(false)
    // Only the opening and the closing count.
  }, [open])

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
      if (!wrong) setText(null)
    }
    setBusy(false)
    setSay(wrong ?? '')
  }
  const readBack = back && <p className="hint">{fill(t.itSays, { lang: langName(take.lang, page) })} <span lang={webLang(take.lang)}>{back}</span></p>
  return (
    <li data-state={his ? 'done' : 'stays'}>
      <b>{fill(t.box, { n })}</b>
      <div className="crosses">
        <p className="crosses-hers" lang={webLang(take.lang)}>{take.line}</p>
        {his ? <q lang={webLang(theirs)}>{his}</q> : <small>{chosen ? t.staysOwn.split(/(?<=[.।])\s+/)[0] : t.staysOwn}</small>}
        {his && readBack}
        {his && check && !check.clean && <p className="hint"><Differs check={check} from={`${check.heard} ${his}`} lang={theirs} /></p>}
        {!his && !chosen && maybe && !open && (
          <div className="maybe">
            <p className="hint">{t.maybeSo}</p>
            <q lang={webLang(theirs)}>{maybe}</q>
            {readBack}
            <button type="button" className="quiet" aria-busy={busy} disabled={busy} onClick={() => void send(maybe)}>{busy ? t.working : t.useWords}</button>
          </div>
        )}
        {text === null ? (
          <div className="crosses-do">
            {carried.take && <button type="button" className="quiet" onClick={() => void play(loadClip(carried.take!.clip))}><Icon name="play" /> {t.theVoice}</button>}
            <button type="button" className="quiet" disabled={busy} onClick={() => setText(his ?? maybe ?? '')}>{t.fix}</button>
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
              {his && <button type="button" className="quiet" disabled={busy} onClick={() => void send('')}>{mine ? t.keepMine : t.keepHers}</button>}
              <button type="button" className="quiet" disabled={busy} onClick={() => { setText(null); setSay(''); setTurned(false) }}>{t.asItWas}</button>
            </div>
          </>
        )}
        {say && <Alert>{say}</Alert>}
      </div>
    </li>
  )
}
