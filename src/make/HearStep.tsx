import { useCallback, useEffect, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Lang, Take, VoiceId } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { loadClip } from '../sound.ts'
import { Curtain } from '../ui/Curtain.tsx'
import { FACE_WORDS } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import type { usePlayer } from '../usePlayer.ts'
import type { Box } from './draft.ts'
import { CAST_NAMES } from './TouchStep.tsx'

const MOST_TRIES = 3

type Props = {
  box: Box
  n: number
  lang: Lang
  player: ReturnType<typeof usePlayer>
  onWaiting(w: boolean): void
  onChange(p: Partial<Box>): void
  onNext(): void
}

export function HearStep({ box, n, lang, player, onWaiting, onChange, onNext }: Props) {
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState<0 | 1 | 2>(0)
  const [fail, setFail] = useState<ApiFail | null>(null)
  const [wrong, setWrong] = useState(false)
  const call = useRef<AbortController | null>(null)
  const { play } = player

  const perform = useCallback(async (tries: number, engine?: 'plain') => {
    if (!box.face) return
    call.current?.abort()
    const mine = new AbortController()
    call.current = mine
    const clocks = [setTimeout(() => setSlow(1), 8000), setTimeout(() => setSlow(2), 25_000)]
    setBusy(true)
    setSlow(0)
    setFail(null)
    setWrong(false)
    onWaiting(true)
    try {
      const { take, trace } = await api.perform({ line: box.line, lang, face: box.face, voice: box.voice }, engine, mine.signal)
      const sound = await loadClip(take.clip)
      if (mine.signal.aborted) return
      onWaiting(false)
      onChange({ take: better(box.take, take), trace, tries, plays: 'performed' })
      setBusy(false)
      void play(sound)
    } catch (e) {
      if (mine.signal.aborted) return
      onWaiting(false)
      setBusy(false)
      setFail(e instanceof ApiFail ? e : new ApiFail('server', 'That sound could not be played. Try again?', true))
    } finally {
      clocks.forEach(clearTimeout)
    }
  }, [box.face, box.line, box.take, box.voice, lang, onChange, onWaiting, play])

  // The first performance starts by itself. Leaving this box cancels it.
  const first = useRef(perform)
  const needsOne = useRef(!box.take && box.plays !== 'own')
  useEffect(() => {
    if (needsOne.current) void first.current(0)
    return () => call.current?.abort()
  }, [])

  const again = () => {
    if (box.plays === 'own' && box.own) void play(loadClip(box.own))
    else if (box.take) void play(loadClip(box.take.clip))
  }

  const name = CAST_NAMES[box.voice as VoiceId]
  if (busy) {
    return (
      <div role="status">
        <h1 id="step">{name} is getting ready.</h1>
        {slow > 0 && <p className="big">Still getting ready. Feelings take a while.</p>}
        {slow === 2 && <button type="button" className="quiet" onClick={() => void perform(box.tries, 'plain')}>Use the plainer voice now</button>}
      </div>
    )
  }
  if (fail) {
    return (
      <>
        <h1 id="step">{fail.message}</h1>
        <div className="row">
          {fail.retry && <button type="button" className="button" onClick={() => void perform(box.tries)}><Icon name="again" /> Try again</button>}
          {box.own && <button type="button" className="quiet" onClick={() => { setFail(null); onChange({ plays: 'own' }) }}>Use the recording</button>}
          <button type="button" className="quiet" onClick={() => onChange({ step: 'say' })}>Change the words</button>
        </div>
      </>
    )
  }
  if (box.plays === 'own') {
    return (
      <>
        <h1 id="step">This box plays the recording.</h1>
        <div className="row">
          <button type="button" className="button" onClick={onNext}>{n === 2 ? 'See the comic' : 'Next box'} <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={again}><Icon name="play" /> Hear it</button>
          <button type="button" className="quiet" onClick={() => onChange({ step: 'say' })}>Change the words</button>
        </div>
      </>
    )
  }
  if (!box.take) return null
  const { check } = box.take
  return (
    <>
      <h1 id="step">{name} said it.</h1>
      <blockquote className="line">
        <p lang={webLang(lang)}>{box.line}</p>
        <p className="second">{FACE_WORDS[box.face!].en}{box.take.arm === 'plain-mood' ? '. Plainer voice today.' : ''}</p>
      </blockquote>
      {!check.clean && <p className="hint">{differs(box.take)}</p>}
      <div className="row">
        <button type="button" className="button" onClick={onNext}>{n === 2 ? 'See the comic' : 'Next box'} <Icon name="next" /></button>
        <button type="button" className="quiet" onClick={again}><Icon name="again" /> Again</button>
        {!wrong && <button type="button" className="quiet" onClick={() => { player.stop(); setWrong(true) }}>Not like that</button>}
      </div>
      {wrong && (
        <div className="row" role="group" aria-label="What was wrong?">
          {box.tries < MOST_TRIES - 1 ? (
            <button type="button" className="quiet" onClick={() => void perform(box.tries + 1)}>Wrong feeling</button>
          ) : (
            <p className="hint">{name} tried three times. Pick another face, or keep this one.</p>
          )}
          <button type="button" className="quiet" onClick={() => onChange({ step: 'say' })}>Wrong word</button>
          <button type="button" className="quiet" onClick={() => onChange({ step: 'touch' })}>Wrong voice</button>
          <button type="button" className="quiet" onClick={() => onChange({ step: 'face' })}>Another face</button>
        </div>
      )}
      <Curtain trace={box.trace} />
    </>
  )
}

/** A new take replaces the old one unless it lost words that the old one kept. */
function better(old: Take | null, now: Take): Take {
  return old && old.check.clean && !now.check.clean ? old : now
}

export function differs(t: Take): string {
  const said = (n: number, what: string) => (n ? `${n} ${n === 1 ? 'word' : 'words'} ${what}` : '')
  return [said(t.check.missing.length, 'missing'), said(t.check.added.length, 'added')].filter(Boolean).join(', ')
}
