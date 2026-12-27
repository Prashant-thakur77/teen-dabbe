import { useEffect, useRef, useState, type ReactNode } from 'react'
import { inEnglishLetters, langOf, webLang } from '../../shared/languages.ts'
import { LIMITS, type Lang, type Pair, type Trace } from '../../shared/types.ts'
import { api, ApiFail, type Heard } from '../api.ts'
import { loadClip, record, wake, type Loaded, type Recorder, type Recording } from '../sound.ts'
import { sayFail, useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { Icon } from '../ui/icons.tsx'
import { Marked } from '../ui/Marked.tsx'
import type { Box } from './draft.ts'
import { Differs } from './HearStep.tsx'
import { NO_KEY, SampleLines, savedVoice } from './SampleLines.tsx'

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
type Mode = 'choose' | 'whose' | 'code' | 'recording' | 'hearing' | 'heard' | 'type' | 'letters'

/** A grown-up's voice needs nothing, a child's voice needs a family code. */
type Speaker = { whose: 'grown-up' | 'child'; code: string }
const GROWN_UP: Speaker = { whose: 'grown-up', code: '' }
/** Kept for this visit, so the child's next box takes one tap. */
let familyCode = ''

/** Words that were typed but not sent yet outlive a reload, in this tab only. Leaving the step forgets them. */
const TYPED = 'td.typed'
function halfTyped(): string {
  try { return sessionStorage.getItem(TYPED) ?? '' } catch { return '' }
}
function holdTyped(text: string): void {
  try { if (text) sessionStorage.setItem(TYPED, text); else sessionStorage.removeItem(TYPED) } catch { /* Nothing is kept then. */ }
}

export function SayStep({ box, lang, adult = false, speaks, play, stop, onChange }: Props) {
  const t = useText()
  const [mode, setMode] = useState<Mode>(box.line || halfTyped() ? 'type' : 'choose')
  const [text, setText] = useState(box.line || halfTyped())
  const [heard, setHeard] = useState<Heard | null>(null)
  const [tape, setTape] = useState<Recording | null>(null)
  const [say, setSay] = useState('')
  const [level, setLevel] = useState(0)
  const [code, setCode] = useState('')
  const [turned, setTurned] = useState<{ typed: string; line: string } | null>(null)
  const [turning, setTurning] = useState(false)
  /** Asked again for each box, because the next one may be the child's. */
  const speaker = useRef<Speaker | null>(adult ? GROWN_UP : null)
  /** Typed letters that stay as they are, because turning them failed. */
  const asTyped = useRef('')
  const recorder = useRef<Recorder | null>(null)
  /** From the tap until the tape has stopped. A second tap in that time is not a second recording. */
  const taping = useRef(false)
  const alive = useRef(true)
  /** Everything asked of Sarvam on the way to these words. */
  const steps = useRef<Trace[]>([])

  useEffect(() => holdTyped(text), [text])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      holdTyped('')
      recorder.current?.stop()
    }
  }, [])

  useEffect(() => {
    if (mode !== 'recording') return
    const id = setInterval(() => setLevel(recorder.current?.level() ?? 0), 60)
    return () => clearInterval(id)
  }, [mode])

  const start = async (who = speaker.current) => {
    if (!who) return setMode('whose')
    if (taping.current) return
    taping.current = true
    speaker.current = who
    stop()
    wake()
    setSay('')
    try {
      recorder.current = await record()
    } catch {
      taping.current = false
      setSay(t.noMic)
      return setMode('type')
    }
    if (!alive.current) return recorder.current.stop()
    setMode('recording')
    const got = await recorder.current.result
    recorder.current = null
    taping.current = false
    if (!alive.current) return
    if (!got) {
      setSay(t.tooShort)
      return setMode('choose')
    }
    setTape(got)
    setMode('hearing')
    try {
      const h = await api.hear(got, lang, who.whose, who.code)
      steps.current.push(...h.trace)
      if (!alive.current) return
      setHeard(h)
      setText(h.line)
      setMode('heard')
    } catch (e) {
      if (!alive.current) return
      const fail = e as ApiFail
      if (fail.code === 'consent_needed') {
        familyCode = ''
        speaker.current = null
      }
      setSay(sayFail(fail, t))
      setMode(fail.code === 'consent_needed' ? 'choose' : 'type')
    }
  }

  const use = (line: string, spoken: boolean, as = langOf(line, lang)) => onChange({ line, lang: as, spoken, own: spoken ? (tape?.clip ?? box.own) : null, take: null, trace: steps.current, step: 'face', plays: 'performed', tapeLost: false, ...savedVoice(line) })

  /** Writes a line in the letters of its language. Nothing back means it did not work, and the page says why. */
  const turn = async (line: string): Promise<string> => {
    setTurning(true)
    setSay('')
    try {
      const r = await api.letters(line, lang)
      steps.current.push(...r.trace)
      return alive.current ? r.line : ''
    } catch (e) {
      if (alive.current) setSay(sayFail(e as ApiFail, t))
      return ''
    } finally {
      setTurning(false)
    }
  }
  /** Shown before the voice speaks, so a person sees which words it will read. */
  const typed = async (line: string) => {
    if (!line || turning) return
    if (!inEnglishLetters(line, lang) || line === asTyped.current) return use(line, !!heard && !!tape)
    const own = await turn(line)
    if (!own) return void (asTyped.current = line)
    setTurned({ typed: line, line: own })
    setMode('letters')
  }

  if (mode === 'whose') {
    return (
      <>
        <h1 id="step">{t.whose}</h1>
        <div className="row">
          <button type="button" className="button" onClick={() => void start(GROWN_UP)}>{t.grownUps}</button>
          <button type="button" className="button" onClick={() => (familyCode ? void start({ whose: 'child', code: familyCode }) : setMode('code'))}>{t.childs}</button>
        </div>
        <p className="hint">{t.notKept}</p>
      </>
    )
  }
  if (mode === 'code') {
    return (
      <form onSubmit={(e) => { e.preventDefault(); familyCode = code.trim(); void start({ whose: 'child', code: familyCode }) }}>
        <h1 id="step">{t.sayForChild}</h1>
        <p className="big">{t.justAsChild}</p>
        <div className="row">
          <button type="button" className="button" onClick={() => void start(GROWN_UP)}><Icon name="mic" /> {t.iSay}</button>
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
        <blockquote className="line"><p lang={webLang(lang)}><Marked line={heard.line} words={[]} near={heard.apart.flatMap(([one]) => one)} /></p></blockquote>
        {heard.apart.length > 0 && <p className="hint"><Differs check={asCheck(heard.apart)} from={heard.line} lang={lang} /></p>}
        <div className="row">
          <button type="button" className="button" onClick={() => use(heard.line, true)}>{t.yesIt} <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={() => void start()}><Icon name="mic" /> {t.sayAgain}</button>
          <button type="button" className="quiet" onClick={() => setMode('type')}>{t.fix}</button>
          {tape && <button type="button" className="quiet" onClick={() => void play(loadClip(tape.clip))}><Icon name="play" /> {t.hearTape}</button>}
          {tape && !heard.sure && (
            <button type="button" className="quiet" onClick={() => onChange({ line: heard.line, lang: langOf(heard.line, lang), spoken: true, own: tape.clip, take: null, trace: steps.current, plays: 'own', tapeLost: false, step: 'hear', face: null })}>{t.useTape}</button>
          )}
        </div>
      </>
    )
  }
  if (mode === 'letters' && turned) {
    return (
      <>
        <h1 id="step">{t.isIt}</h1>
        <blockquote className="line"><p lang={webLang(lang)}>{turned.line}</p></blockquote>
        <div className="row">
          <button type="button" className="button" onClick={() => use(turned.line, !!heard && !!tape)}>{t.yesIt} <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={() => { setText(turned.line); setMode('type') }}>{t.fix}</button>
          <button type="button" className="quiet" onClick={() => use(turned.typed, !!heard && !!tape, 'en-IN')}>{t.asTyped}</button>
        </div>
      </>
    )
  }
  if (mode === 'type') {
    const left = LIMITS.line - text.length
    return (
      <form onSubmit={(e) => { e.preventDefault(); void typed(text.trim()) }}>
        <Ask of="what" />
        {say && <p className="hint" role="status">{say}</p>}
        {box.tapeLost && !tape && <p className="hint" role="status">{t.tapeLost}</p>}
        <label className="field">
          <span>{t.words}</span>
          <textarea value={text} rows={2} lang={webLang(lang)} maxLength={LIMITS.line} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} />
        </label>
        {left < 30 && <p className="hint">{text.length} / {LIMITS.line}</p>}
        {lang !== 'en-IN' && /[a-z]{2}/i.test(text) && !inEnglishLetters(text, lang) && (
          <button type="button" className="quiet" disabled={turning} onClick={() => void turn(text).then((line) => line && setText(line))}>{t.letters}</button>
        )}
        <div className="row">
          <button type="submit" className="button" disabled={!text.trim() || turning}>{turning ? t.working : t.useWords} {!turning && <Icon name="next" />}</button>
          <button type="button" className="quiet" onClick={() => void start()}><Icon name="mic" /> {t.sayInstead}</button>
        </div>
        {speaks}
        {NO_KEY && <SampleLines lang={lang} onPick={(line) => use(line, false)} />}
      </form>
    )
  }
  return (
    <>
      <Ask of="what" />
      {say && <p className="hint" role="status">{say}</p>}
      {NO_KEY && <SampleLines lang={lang} onPick={(line) => use(line, false)} />}
      <div className="row says">
        <div className="mic-side">
          <button type="button" className="mic" aria-label={t.sayIt} onClick={() => void start()}><Icon name="mic" /></button>
          <b>{t.tapTalk}</b>
        </div>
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

/** Two hearings of one recording. What only the second one has is a word that may be missing here. */
const asCheck = (apart: Pair[]) => ({
  missing: apart.flatMap(([one, other]) => (one.length ? [] : other)),
  added: [],
  changed: apart.filter(([one]) => one.length),
})
