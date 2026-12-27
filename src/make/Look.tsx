import { useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import { LIMITS, type Lang } from '../../shared/types.ts'
import { fill, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Icon } from '../ui/icons.tsx'

/** One box on its way into his language: what she said, what he will hear, and what the three translators had to offer when none was sure. */
export type Crossing = { n: number; hers: string; from: Lang; his: string | null; /** Their own wish, and not our doubt. */ chosen?: boolean; maybe?: string; play?: () => void }
type Props = {
  row: Crossing
  theirs: Lang
  /** The parent's own words for him, or nothing to let him hear hers. It fails with something to say. */
  onHis(his: string): Promise<string | null>
}

/** A parent who reads both languages knows better than any translator, so nothing goes out before they have seen it. */
export function Look({ row: { n, hers, from, his, chosen, maybe, play }, theirs, onHis }: Props) {
  const t = useText()
  const [text, setText] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const send = async (line: string) => {
    setBusy(true)
    const wrong = await onHis(line)
    setBusy(false)
    setSay(wrong ?? '')
    if (!wrong) setText(null)
  }
  return (
    <li data-state={his ? 'done' : 'stays'}>
      <b>{fill(t.box, { n })}</b>
      <div className="crosses">
        <p className="crosses-hers" lang={webLang(from)}>{hers}</p>
        {his ? <q lang={webLang(theirs)}>{his}</q> : <small>{chosen ? t.staysOwn.split(/(?<=[.।])\s+/)[0] : t.staysOwn}</small>}
        {text === null ? (
          <div className="crosses-do">
            {play && <button type="button" className="quiet" onClick={play}><Icon name="play" /> {t.theVoice}</button>}
            <button type="button" className="quiet" onClick={() => setText(his ?? maybe ?? '')}>{t.fix}</button>
          </div>
        ) : (
          <>
            <label className="field">
              <span>{t.hisLine}</span>
              <textarea value={text} rows={2} lang={webLang(theirs)} maxLength={LIMITS.line} autoFocus onChange={(e) => setText(e.target.value)} />
            </label>
            <p className="hint">{t.asYouWrite}</p>
            <div className="crosses-do">
              <button type="button" className="button small" aria-busy={busy} disabled={busy || !text.trim()} onClick={() => void send(text.trim())}>{busy ? t.working : t.useWords}</button>
              {his && <button type="button" className="quiet" disabled={busy} onClick={() => void send('')}>{t.keepHers}</button>}
              <button type="button" className="quiet" disabled={busy} onClick={() => { setText(null); setSay('') }}>{t.asItWas}</button>
            </div>
          </>
        )}
        {say && <Alert>{say}</Alert>}
      </div>
    </li>
  )
}
