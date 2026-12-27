import { useEffect, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import { LIMITS, type Lang, type Note } from '../../shared/types.ts'
import { api, type ApiFail } from '../api.ts'
import { MESSAGE, record, wake, type Recorder, type Recording } from '../sound.ts'
import { fill, langName, sayFail, useLang, useText } from '../text/index.tsx'
import { Icon } from '../ui/icons.tsx'
import { NO_KEY } from './SampleLines.tsx'

type Mode = 'closed' | 'recording' | 'writing' | 'open'

/**
 * A parent says a few words to go with the comic, and they stand in the message in the language of the one who gets it.
 * They can be changed or left out. Neither the voice nor the words are kept: they go from this page into the parent's own message.
 */
export function useSayMore(theirs: Lang) {
  const [mode, setMode] = useState<Mode>('closed')
  const [note, setNote] = useState<Note | null>(null)
  const [text, setText] = useState('')
  const [say, setSay] = useState('')
  const [level, setLevel] = useState(0)
  const recorder = useRef<Recorder | null>(null)
  const alive = useRef(true)
  const busy = useRef(false)
  const t = useText()

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      recorder.current?.stop()
    }
  }, [])
  useEffect(() => {
    if (mode !== 'recording') return
    const id = setInterval(() => setLevel(recorder.current?.level() ?? 0), 60)
    return () => clearInterval(id)
  }, [mode])

  /** What was there before stays until there is something better. */
  const back = (why: string) => {
    setSay(why)
    setMode('open')
  }
  const write = async (got: Recording) => {
    setMode('writing')
    const written = await api.note(got, theirs)
    if (!alive.current) return
    if (!written.said) return back(t.heardNothing)
    setNote(written)
    setText(written.theirs || written.said)
    back(written.theirs ? '' : t.noteOwn)
  }
  const doing = async (it: () => Promise<void>) => {
    if (busy.current) return
    busy.current = true
    setSay('')
    try {
      await it()
    } catch (e) {
      if (alive.current) back(e instanceof Error && 'code' in e && typeof e.code === 'string' ? sayFail(e as ApiFail, t) : t.noMic)
    } finally {
      busy.current = false
    }
  }
  const start = () => {
    wake()
    return doing(async () => {
      const now = (recorder.current = await record(MESSAGE))
      if (!alive.current) return now.stop()
      setMode('recording')
      const got = await now.result
      recorder.current = null
      if (!alive.current) return
      if (!got) return back(t.tooShort)
      await write(got)
    })
  }
  /** Without a key there is one saved message, spoken by a voice that Sarvam made. */
  const sample = () => doing(async () => write(await savedMessage()))
  const leave = () => {
    setNote(null)
    setText('')
    setSay('')
    setMode('closed')
  }
  return { mode, note, text, setText, say, level, start: NO_KEY ? sample : start, leave, stop: () => recorder.current?.stop(), theirs }
}

type More = ReturnType<typeof useSayMore>

async function savedMessage(): Promise<Recording> {
  const bytes = new Uint8Array(await (await fetch('/sample/note.mp3')).arrayBuffer())
  return { clip: { mime: 'audio/mpeg', b64: btoa(bytes.reduce((s, b) => s + String.fromCharCode(b), '')) }, seconds: 0 }
}

export function SayMoreButton({ more }: { more: More }) {
  const t = useText()
  if (more.mode !== 'closed') return null
  return (
    <div className="more-ask">
      <button type="button" className="quiet" onClick={() => void more.start()}><Icon name="mic" /> {t.note}</button>
      {NO_KEY ? <p className="hint" lang="en">No key here, so this takes a saved message instead of your microphone.</p> : <p className="hint">{t.noteHow}</p>}
    </div>
  )
}

export function SayMore({ more }: { more: More }) {
  const t = useText()
  const page = useLang()
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (more.mode === 'open') field.current?.focus({ preventScroll: true })
  }, [more.mode])
  if (more.mode === 'closed') return null
  if (more.mode === 'recording') {
    return (
      <div className="more-say taping">
        <button type="button" autoFocus className="mic on" style={{ boxShadow: `0 0 0 ${4 + more.level * 16}px rgb(226 58 46 / .28)` }} onClick={more.stop} aria-label={t.stop}><Icon name="stop" /></button>
        <p><b>{t.listening}</b> {t.stopsAlone}</p>
      </div>
    )
  }
  if (more.mode === 'writing') return <p className="more-say" role="status"><b>{t.writing}</b></p>
  const { note } = more
  return (
    <div className="more-say">
      {more.say && <p className="hint" role="status">{more.say}</p>}
      <label className="field">
        <span>{t.noteField}</span>
        <textarea ref={field} rows={3} maxLength={LIMITS.note} lang={note?.theirs ? webLang(more.theirs) : undefined} value={more.text} onChange={(e) => more.setText(e.target.value)} />
      </label>
      {note?.theirs && note.theirs !== note.said && <p className="hint">{t.noteSaid} <q lang={note.from && webLang(note.from)}>{note.said}</q></p>}
      {/* It says what we wrote. Once the parent has changed that, it would be about another message. */}
      {note?.back && note.from && more.text === note.theirs && <p className="hint">{fill(t.itSays, { lang: langName(note.from, page) })} <q lang={webLang(note.from)}>{note.back}</q></p>}
      <div className="more-two">
        <button type="button" className="quiet" onClick={() => void more.start()}><Icon name="mic" /> {t.sayAgain}</button>
        <button type="button" className="quiet" onClick={more.leave}>{t.noteOut}</button>
      </div>
    </div>
  )
}
