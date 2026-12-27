import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Lang, Take, WordCheck } from '../../shared/types.ts'
import { asWritten } from '../../shared/words.ts'
import type { MissRow } from '../../shared/evidence.ts'
import { api, ApiFail } from '../api.ts'
import { sharesCounts } from '../keep.ts'
import { loadClip, type Loaded } from '../sound.ts'
import { fill, sayFail, useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { Curtain } from '../ui/Curtain.tsx'
import { Icon } from '../ui/icons.tsx'
import { asSaid } from '../ui/Reveal.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import type { usePlayer } from '../usePlayer.ts'
import type { Box } from './draft.ts'
import { nameOf } from './TouchStep.tsx'

const MOST_TRIES = 3
/** The words were turned down, so the recording of them cannot go on either. */
const STOPPED = new Set<string>(['tell_someone', 'too_private', 'unkind', 'not_for_children'])

/** For whoever wants to see the work behind a box while making it. A child's page leaves it to the grown-up's part. */
export const CURTAIN = new URLSearchParams(location.search).has('curtain')

type Props = {
  box: Box
  /** What the last button says. */
  next: string
  lang: Lang
  player: ReturnType<typeof usePlayer>
  onWaiting(w: boolean): void
  onChange(p: Partial<Box>): void
  onNext(): void
}

export function HearStep({ box, next, lang, player, onWaiting, onChange, onNext }: Props) {
  const t = useText()
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState<0 | 1 | 2>(0)
  const [fail, setFail] = useState<ApiFail | null>(null)
  const [wrong, setWrong] = useState(false)
  /** The last try lost a word that the one before it had, so that one stays. */
  const [earlier, setEarlier] = useState(false)
  const call = useRef<AbortController | null>(null)
  const { play } = player

  /** One piece of work at a time. The clock tells her that it takes longer, and leaving the box ends it. */
  const run = useCallback(async (work: (signal: AbortSignal) => Promise<void>) => {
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
      await work(mine.signal)
      if (!mine.signal.aborted) setBusy(false)
    } catch (e) {
      if (mine.signal.aborted) return
      setBusy(false)
      setFail(e instanceof ApiFail ? e : new ApiFail('server', t.broke, true))
      // What she told is hers. It does not stay on a phone that others pick up.
      if (e instanceof ApiFail && e.code === 'tell_someone') onChange({ line: '', own: null, trace: [], plays: 'performed' })
    } finally {
      if (!mine.signal.aborted) onWaiting(false)
      clocks.forEach(clearTimeout)
    }
  }, [onChange, onWaiting, t])

  const perform = useCallback(async (tries: number, engine?: 'plain') => {
    const { face } = box
    if (!face) return
    let sound: Loaded | undefined
    await run(async (signal) => {
      const { take, proof, trace } = await api.perform({ line: box.line, lang, face, voice: box.voice }, engine, signal)
      const kept = better(box.take, take)
      const loaded = await loadClip(kept.clip)
      if (signal.aborted) return
      setEarlier(kept !== take)
      onChange({ take: kept, proof, trace: [...box.trace, ...trace], tries, plays: 'performed' })
      sound = loaded
    })
    if (sound) void play(sound)
  }, [box, lang, onChange, play, run])

  /** A recording that stays as it is never meets the voice, so its words are looked at here. */
  const [fits, setFits] = useState(box.plays === 'own' && !!box.take)
  const keepTape = useCallback(() => run(async (signal) => {
    const { trace } = await api.fit(box.line, lang, signal)
    if (signal.aborted) return
    onChange({ plays: 'own', trace: [...box.trace, ...trace] })
    setFits(true)
  }), [box.line, box.trace, lang, onChange, run])

  // The first performance starts by itself. Leaving this box cancels it.
  const first = useRef(() => (box.plays === 'own' ? keepTape() : perform(0)))
  const needsOne = useRef(!box.take)
  useEffect(() => {
    // One tick later, so a step that is taken away at once has asked for nothing.
    const begin = needsOne.current ? setTimeout(() => void first.current()) : undefined
    return () => {
      clearTimeout(begin)
      call.current?.abort()
    }
  }, [])

  const again = () => {
    if (box.plays === 'own' && box.own) void play(loadClip(box.own))
    else if (box.take) void play(loadClip(box.take.clip))
  }

  /** Counts a take that did not land. Without a grown-up's yes this sends nothing, and it never sends the words. */
  const tell = (kind: MissRow['kind']) => {
    if (sharesCounts() && box.proof) api.miss({ kind, take: box.tries + 1, proof: box.proof }).catch(() => {})
  }

  const name = nameOf(box.voice, t)
  if (busy) {
    return (
      <div role="status">
        <h1 id="step">{box.plays === 'own' ? t.working : fill(t.ready, { name })}</h1>
        {slow > 0 && <p className="big">{t.slow}</p>}
        {slow === 2 && box.plays !== 'own' && <button type="button" className="quiet" onClick={() => void perform(box.tries, 'plain')}>{t.plainer}</button>}
      </div>
    )
  }
  if (fail) {
    return (
      <>
        {fail.code === 'tell_someone' ? <><Ask of="tellSomeone" /><p className="big">{t.tellHelp}</p></> : <h1 id="step">{sayFail(fail, t)}</h1>}
        <div className="row">
          {fail.retry && <button type="button" className="button" onClick={() => void (box.plays === 'own' ? keepTape() : perform(box.tries))}><Icon name="again" /> {t.tryAgain}</button>}
          {fail.retry && fail.code !== 'offline' && box.plays !== 'own' && <button type="button" className="quiet" onClick={() => void perform(box.tries, 'plain')}>{t.plainer}</button>}
          {box.own && box.plays !== 'own' && !STOPPED.has(fail.code) && <button type="button" className="quiet" onClick={() => void keepTape()}>{t.useTape}</button>}
          <button type="button" className="quiet" onClick={() => onChange({ step: 'say' })}>{t.fix}</button>
        </div>
      </>
    )
  }
  if (box.plays === 'own') {
    if (!fits) return null
    return (
      <>
        <h1 id="step">{t.tapeBox}</h1>
        <div className="row">
          <button type="button" className="button" onClick={onNext}>{next} <Icon name="next" /></button>
          <button type="button" className="quiet" onClick={again}><Icon name="play" /> {t.again}</button>
          {box.take && <button type="button" className="quiet" onClick={() => onChange({ plays: 'performed' })}>{t.useVoice}</button>}
          <button type="button" className="quiet" onClick={() => onChange({ step: 'say' })}>{t.fix}</button>
        </div>
      </>
    )
  }
  if (!box.take) return null
  const { check } = box.take
  return (
    <>
      <h1 id="step">{fill(t.saidIt, { name })}</h1>
      <blockquote className={asSaid(box.face, box.take.line)}>
        <SpokenLine large line={box.take.line} lang={lang} beats={box.take.beats} playing={player.playing} />
        <p className="second">{t.faces[box.face!]}{box.take.arm === 'plain-mood' ? `. ${t.plainToday}` : ''}</p>
      </blockquote>
      {earlier && <p className="hint" role="status">{t.keptEarlier}</p>}
      {!check.clean && <p className="hint"><Differs check={check} from={`${check.heard} ${box.take.line}`} lang={box.take.lang} /></p>}
      <div className="row">
        <button type="button" className="button" onClick={onNext}>{next} <Icon name="next" /></button>
        <button type="button" className="quiet" onClick={again}><Icon name="again" /> {t.again}</button>
        {!wrong && <button type="button" className="quiet" onClick={() => { player.stop(); setWrong(true) }}>{t.notLike}</button>}
      </div>
      {wrong && (
        <div className="row" role="group" aria-label={t.notLike}>
          {box.tries < MOST_TRIES - 1 ? (
            <button type="button" className="quiet" onClick={() => { tell('feeling'); void perform(box.tries + 1) }}>{t.wrongFeeling}</button>
          ) : (
            <p className="hint">{t.enough}</p>
          )}
          <button type="button" className="quiet" onClick={() => { tell('word'); onChange({ step: 'say' }) }}>{t.wrongWord}</button>
          <button type="button" className="quiet" onClick={() => { tell('voice'); onChange({ step: 'touch' }) }}>{t.wrongVoice}</button>
          <button type="button" className="quiet" onClick={() => onChange({ step: 'face' })}>{t.otherFace}</button>
          {box.own && <button type="button" className="quiet" onClick={() => { player.stop(); void keepTape() }}>{t.useTape}</button>}
        </div>
      )}
      {CURTAIN && <Curtain trace={[...(box.asked?.trace ?? []), ...box.trace]} />}
    </>
  )
}

/** A new take replaces the old one unless it lost words that the old one kept. */
function better(old: Take | null, now: Take): Take {
  return old && old.check.clean && !now.check.clean ? old : now
}

/** Says which words are lost, added or perhaps others, spelt as they are in `from`. The words are marked as their own language, for the right letters and the right reading voice. */
export function Differs({ check, from, lang }: { check: Pick<WordCheck, 'missing' | 'added' | 'changed'>; from: string; lang: Lang }) {
  const t = useText()
  const own = (words: string[]) => asWritten(words, from)
  const parts: [say: string, words: string][] = [
    [t.wordsMissing, own(check.missing).join(', ')],
    [t.wordsAdded, own(check.added).join(', ')],
    [t.wordsChanged, (check.changed ?? []).map((pair) => pair.filter((w) => w.length).map((w) => own(w).join(' ')).join(' → ')).join(', ')],
  ]
  return parts.filter(([, words]) => words).map(([say, words], i) => {
    const [before, after] = say.split('{n}')
    return <Fragment key={say}>{i > 0 && '. '}{before}<span lang={webLang(lang)}>{words}</span>{after}</Fragment>
  })
}
