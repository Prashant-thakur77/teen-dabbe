import { useEffect, useRef, useState, type ReactNode } from 'react'
import { langOf, webLang } from '../../shared/languages.ts'
import { LIMITS, type Lang, type Trace } from '../../shared/types.ts'
import { api, ApiFail, type Heard } from '../api.ts'
import { loadClip, record, wake, type Loaded, type Recorder, type Recording } from '../sound.ts'
import { sayFail, useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { Icon } from '../ui/icons.tsx'
import type { Box } from './draft.ts'

type Props = {
  box: Box
  lang: Lang
  /** Grandfather's page: the speaker is a grown-up, so nobody asks whose voice it is. */
  adult?: boolean
  /** Which language the words are in. A wrong one is why most words are not heard. */
  speaks?: ReactNode
  play(s: Promise<Loaded>): Promise<boolean>
  stop(): void
  onChange(p: Partial<Box>): void
}
type Mode = 'choose' | 'whose' | 'code' | 'recording' | 'hearing' | 'heard' | 'type'

/** Asked once for each visit: a grown-up's voice needs nothing, a child's voice needs a family code. */
let speaker: { whose: 'grown-up' | 'child'; code: string } | null = null

export function SayStep({ box, lang, adult = false, speaks, play, stop, onChange }: Props) {
  const t = useText()
  const [mode, setMode] = useState<Mode>(box.line ? 'type' : 'choose')
  const [text, setText] = useState(box.line)
  const [heard, setHeard] = useState<Heard | null>(null)
  const [tape, setTape] = useState<Recording | null>(null)
  const [say, setSay] = useState('')
  const [level, setLevel] = useState(0)
  const [code, setCode] = useState('')
  const recorder = useRef<Recorder | null>(null)
  const alive = useRef(true)
  /** Everything asked of Sarvam on the way to these words. */
  const steps = useRef<Trace[]>([])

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

  const start = async () => {
    if (adult) speaker = { whose: 'grown-up', code: '' }
    if (!speaker) return setMode('whose')
    stop()
    wake()
    setSay('')
    try {
      recorder.current = await record()
    } catch {
      setSay(t.noMic)
      return setMode('type')
    }
    if (!alive.current) return recorder.current.stop()
    setMode('recording')
    const got = await recorder.current.result
    recorder.current = null
    if (!alive.current) return
    if (!got) {
      setSay(t.tooShort)
      return setMode('choose')
    }
    setTape(got)
    setMode('hearing')
    try {
      const h = await api.hear(got, lang, speaker.whose, speaker.code)
      steps.current.push(...h.trace)
      if (!alive.current) return
      setHeard(h)
      setText(h.line)
      setMode('heard')
    } catch (e) {
      if (!alive.current) return
      const fail = e as ApiFail
      if (fail.code === 'consent_needed') speaker = null
      setSay(sayFail(fail, t))
      setMode(fail.code === 'consent_needed' ? 'choose' : 'type')
    }
  }

  const use = (line: string, spoken: boolean) => onChange({ line, lang: langOf(line, lang), spoken, own: spoken ? (tape?.clip ?? box.own) : null, take: null, trace: steps.current, step: 'face', plays: 'performed' })

  if (mode === 'whose') {
    return (
      <>
        <h1 id="step">{t.whose}</h1>
        <div className="row">
          <button type="button" className="button" onClick={() => { speaker = { whose: 'grown-up', code: '' }; void start() }}>{t.grownUps}</button>
          <button type="button" className="button" onClick={() => setMode('code')}>{t.childs}</button>
        </div>
        <p className="hint">{t.notKept}</p>
      </>
    )
  }
  if (mode === 'code') {
    return (
      <form onSubmit={(e) => { e.preventDefault(); speaker = { whose: 'child', code: code.trim() }; void start() }}>
        <h1 id="step">{t.sayForChild}</h1>
        <p className="big">{t.justAsChild}</p>
        <div className="row">
          <button type="button" className="button" onClick={() => { speaker = { whose: 'grown-up', code: '' }; void start() }}><Icon name="mic" /> {t.iSay}</button>
        </div>
        <label className="field"><span>{t.haveCode}</span><input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" /></label>
        <button type="submit" className="quiet" disabled={!code.trim()}>{t.useCode}</button>
      </form>
    )
  }
  if (mode === 'recording') {
    return (
      <>
        <h1 id="step">{t.listening}</h1>
        <button type="button" className="mic on" style={{ boxShadow: `0 0 0 ${8 + level * 34}px rgb(226 58 46 / .28)` }} onClick={() => recorder.current?.stop()} aria-label={t.stop}><Icon name="stop" /></button>
        <p className="hint">{t.stopsAlone}</p>
      </>
    )
  }
  if (mode === 'hearing') {
    return <h1 id="step" role="status">{t.writing}</h1>
  }
  if (mode === 'heard' && heard) {
    if (!heard.line) {
      return (
        <>
          <h1 id="step">{t.heardNothing}</h1>
          <div className="row">
            <button type="button" className="button" onClick={() => void start()}><Icon name="mic" /> {t.sayAgain}</button>
            <button type="button" className="quiet" onClick={() => setMode('type')}>{t.typeIt}</button>
            <button type="button" className="quiet" onClick={() => onChange({ step: 'done', plays: 'silent', line: '' })}>{t.nobody}</button>
          </div>
        </>
      )
    }
    return (
      <>
        <h1 id="step">{heard.sure ? t.heard : t.notSure}</h1>
        <blockquote className="line"><p lang={webLang(lang)}>{heard.line}</p></blockquote>
        <div className="row">
          <button type="button" className="button" onClick={() => use(heard.line, true)}>{t.yesIt} <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={() => void start()}><Icon name="mic" /> {t.sayAgain}</button>
          <button type="button" className="quiet" onClick={() => setMode('type')}>{t.fix}</button>
          {tape && <button type="button" className="quiet" onClick={() => void play(loadClip(tape.clip))}><Icon name="play" /> {t.hearTape}</button>}
          {tape && !heard.sure && (
            <button type="button" className="quiet" onClick={() => onChange({ line: heard.line, lang: langOf(heard.line, lang), spoken: true, own: tape.clip, take: null, trace: steps.current, plays: 'own', step: 'hear', face: null })}>{t.useTape}</button>
          )}
        </div>
      </>
    )
  }
  if (mode === 'type') {
    const left = LIMITS.line - text.length
    return (
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) use(text.trim(), !!heard && !!tape) }}>
        <Ask of="what" />
        {say && <p className="hint" role="status">{say}</p>}
        <label className="field">
          <span>{t.words}</span>
          <textarea value={text} rows={2} lang={webLang(lang)} maxLength={LIMITS.line} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} />
        </label>
        {left < 30 && <p className="hint">{text.length} / {LIMITS.line}</p>}
        {lang !== 'en-IN' && /[a-z]{2}/i.test(text) && (
          <button type="button" className="quiet" onClick={() => void api.letters(text, lang).then((r) => { steps.current.push(...r.trace); if (alive.current) setText(r.line) }).catch((e: ApiFail) => setSay(sayFail(e, t)))}>{t.letters}</button>
        )}
        <div className="row">
          <button type="submit" className="button" disabled={!text.trim()}>{t.useWords} <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={() => void start()}><Icon name="mic" /> {t.sayInstead}</button>
        </div>
        {speaks}
      </form>
    )
  }
  return (
    <>
      <Ask of="what" />
      {say && <p className="hint" role="status">{say}</p>}
      <div className="row">
        <button type="button" className="mic" aria-label={t.sayIt} onClick={() => void start()}><Icon name="mic" /></button>
        <div className="stack">
          <button type="button" className="quiet" onClick={() => setMode('type')}><Icon name="type" /> {t.typeIt}</button>
          <button type="button" className="quiet" onClick={() => onChange({ step: 'done', plays: 'silent', line: '' })}>{t.nobody}</button>
        </div>
      </div>
      <p className="hint">{t.onlyStory} {adult && t.notKept}</p>
      {speaks}
    </>
  )
}
