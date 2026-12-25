import { useEffect, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import { LIMITS, type Lang } from '../../shared/types.ts'
import { api, ApiFail, type Heard } from '../api.ts'
import { loadClip, record, wake, type Loaded, type Recorder, type Recording } from '../sound.ts'
import { Icon } from '../ui/icons.tsx'
import type { Box } from './draft.ts'

type Props = { box: Box; lang: Lang; play(s: Promise<Loaded>): Promise<boolean>; stop(): void; onChange(p: Partial<Box>): void }
type Mode = 'choose' | 'whose' | 'code' | 'recording' | 'hearing' | 'heard' | 'type'

const WHY: Record<string, string> = {
  no_words: 'Kaan heard no words.',
  two_answers: 'Kaan heard it two different ways.',
  other_language: 'That sounded like another language.',
  odd_speed: 'That was very fast or very slow.',
}

/** Asked once for each visit: a grown-up's voice needs nothing, a child's voice needs a family code. */
let speaker: { whose: 'grown-up' | 'child'; code: string } | null = null

export function SayStep({ box, lang, play, stop, onChange }: Props) {
  const [mode, setMode] = useState<Mode>(box.line ? 'type' : 'choose')
  const [text, setText] = useState(box.line)
  const [heard, setHeard] = useState<Heard | null>(null)
  const [tape, setTape] = useState<Recording | null>(null)
  const [say, setSay] = useState('')
  const [level, setLevel] = useState(0)
  const [code, setCode] = useState('')
  const recorder = useRef<Recorder | null>(null)
  const alive = useRef(true)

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
    if (!speaker) return setMode('whose')
    stop()
    wake()
    setSay('')
    try {
      recorder.current = await record()
    } catch {
      setSay('No microphone? Type it.')
      return setMode('type')
    }
    if (!alive.current) return recorder.current.stop()
    setMode('recording')
    const got = await recorder.current.result
    recorder.current = null
    if (!alive.current) return
    if (!got) {
      setSay('Too short. Tap, then talk.')
      return setMode('choose')
    }
    setTape(got)
    setMode('hearing')
    try {
      const h = await api.hear(got, lang, speaker.whose, speaker.code)
      if (!alive.current) return
      setHeard(h)
      setText(h.line)
      setMode('heard')
    } catch (e) {
      if (!alive.current) return
      const fail = e as ApiFail
      if (fail.code === 'consent_needed') speaker = null
      setSay(fail.message)
      setMode(fail.code === 'consent_needed' ? 'choose' : 'type')
    }
  }

  const use = (line: string, spoken: boolean) => onChange({ line, spoken, own: spoken ? (tape?.clip ?? box.own) : null, take: null, step: 'face', plays: 'performed' })

  if (mode === 'whose') {
    return (
      <>
        <h1 id="step">Whose voice is this?</h1>
        <div className="row">
          <button type="button" className="button" onClick={() => { speaker = { whose: 'grown-up', code: '' }; void start() }}>A grown-up's</button>
          <button type="button" className="button" onClick={() => setMode('code')}>A child's</button>
        </div>
        <p className="hint">The recording goes to Sarvam to be written down. We do not keep it.</p>
      </>
    )
  }
  if (mode === 'code') {
    return (
      <form onSubmit={(e) => { e.preventDefault(); speaker = { whose: 'child', code: code.trim() }; void start() }}>
        <h1 id="step">Say her line for her.</h1>
        <p className="big">Say it just as she said it. A child's own voice needs a code that we give to a family after a parent has signed.</p>
        <div className="row">
          <button type="button" className="button" onClick={() => { speaker = { whose: 'grown-up', code: '' }; void start() }}><Icon name="mic" /> I will say it</button>
        </div>
        <label className="field"><span>We have a family code</span><input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" /></label>
        <button type="submit" className="quiet" disabled={!code.trim()}>Use the code</button>
      </form>
    )
  }
  if (mode === 'recording') {
    return (
      <>
        <h1 id="step">Kaan is listening.</h1>
        <button type="button" className="mic on" style={{ boxShadow: `0 0 0 ${8 + level * 34}px rgb(226 58 46 / .28)` }} onClick={() => recorder.current?.stop()} aria-label="Stop"><Icon name="stop" /></button>
        <p className="hint">It stops by itself when you stop talking.</p>
      </>
    )
  }
  if (mode === 'hearing') {
    return <h1 id="step" role="status">Kaan is writing it down…</h1>
  }
  if (mode === 'heard' && heard) {
    if (!heard.line) {
      return (
        <>
          <h1 id="step">Kaan heard nothing.</h1>
          <div className="row">
            <button type="button" className="button" onClick={() => void start()}><Icon name="mic" /> Say it again</button>
            <button type="button" className="quiet" onClick={() => setMode('type')}>Type it</button>
            <button type="button" className="quiet" onClick={() => onChange({ step: 'done', plays: 'silent', line: '' })}>Leave it silent</button>
          </div>
        </>
      )
    }
    return (
      <>
        <h1 id="step">{heard.sure ? 'Kaan heard:' : 'Kaan is not sure.'}</h1>
        <blockquote className="line"><p lang={webLang(lang)}>{heard.line}</p></blockquote>
        {!heard.sure && <p>{WHY[heard.why] ?? ''} Is it right?</p>}
        {heard.cut && <p className="hint">That was long, so we kept the first part.</p>}
        <div className="row">
          <button type="button" className="button" onClick={() => use(heard.line, true)}>Yes, that is it <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={() => void start()}><Icon name="mic" /> Say it again</button>
          <button type="button" className="quiet" onClick={() => setMode('type')}>Fix the words</button>
          {tape && <button type="button" className="quiet" onClick={() => void play(loadClip(tape.clip))}><Icon name="play" /> Hear the recording</button>}
          {tape && !heard.sure && (
            <button type="button" className="quiet" onClick={() => onChange({ line: heard.line, spoken: true, own: tape.clip, take: null, plays: 'own', step: 'hear', face: null })}>Use the recording as it is</button>
          )}
        </div>
      </>
    )
  }
  if (mode === 'type') {
    const left = LIMITS.line - text.length
    return (
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) use(text.trim(), !!heard && !!tape) }}>
        <h1 id="step">What do they say?</h1>
        {say && <p className="hint" role="status">{say}</p>}
        <label className="field">
          <span>Her words</span>
          <textarea value={text} rows={2} lang={webLang(lang)} maxLength={LIMITS.line} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} />
        </label>
        {left < 30 && <p className="hint">{left} letters left</p>}
        {lang !== 'en-IN' && /[a-z]{2}/i.test(text) && (
          <button type="button" className="quiet" onClick={() => void api.letters(text, lang).then((r) => alive.current && setText(r.line)).catch((e: ApiFail) => setSay(e.message))}>Write it in her letters</button>
        )}
        <div className="row">
          <button type="submit" className="button" disabled={!text.trim()}>These words <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={() => void start()}><Icon name="mic" /> Say it instead</button>
        </div>
      </form>
    )
  }
  return (
    <>
      <h1 id="step">What do they say?</h1>
      {say && <p className="hint" role="status">{say}</p>}
      <div className="row">
        <button type="button" className="mic" aria-label="Say it" onClick={() => void start()}><Icon name="mic" /></button>
        <div className="stack">
          <button type="button" className="quiet" onClick={() => setMode('type')}><Icon name="type" /> Type it</button>
          <button type="button" className="quiet" onClick={() => onChange({ step: 'done', plays: 'silent', line: '' })}>Nobody talks here</button>
        </div>
      </div>
      <p className="hint">Say only what they say in the story.</p>
    </>
  )
}
