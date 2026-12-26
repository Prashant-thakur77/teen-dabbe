import { useCallback, useEffect, useRef, useState } from 'react'
import type { Face } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { loadFile } from '../sound.ts'
import { drop, keep as store, kept, keptJson } from '../store.ts'
import { Alert } from '../ui/Alert.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

const LISTEN_FIRST = 700
const PLAYS = 2

type Seat = { person: string; rounds: { round: string; clip: string }[]; at: number }
const keyOf = (panel: string) => `td.listen.${panel}`
const PERSON = 'td.listener'

const read = (panel: string): Seat | null => keptJson(keyOf(panel)) as Seat | null

/** The listening test. Twelve lines, one guess each, no answers, nothing on the page that hints at one. */
export function Listen({ panel }: { panel: string }) {
  const [seat, setSeat] = useState<Seat | null>(() => read(panel))
  const [say, setSay] = useState('')
  const [busy, setBusy] = useState(false)

  const keep = useCallback((s: Seat) => {
    setSeat(s)
    store(keyOf(panel), JSON.stringify(s))
  }, [panel])
  /** The seat is too old for the server. The same person sits down again, and a line counts once however often it is heard. */
  const over = useCallback((why: string) => {
    drop(keyOf(panel))
    setSeat(null)
    setSay(why)
  }, [panel])

  const start = async (hindi: boolean, first: boolean) => {
    setBusy(true)
    setSay('')
    try {
      const person = kept(PERSON) ?? crypto.randomUUID()
      store(PERSON, person)
      const { rounds } = await api.sitDown(panel, { hindi, first, person })
      keep({ person, rounds, at: 0 })
    } catch (e) {
      setSay(e instanceof ApiFail ? e.message : 'The test could not start. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <main className="plain listen">
        {!seat ? (
          <Questions busy={busy} say={say} onStart={(h, f) => void start(h, f)} />
        ) : seat.at < seat.rounds.length ? (
          <OneLine key={seat.at} panel={panel} seat={seat} onDone={() => keep({ ...seat, at: seat.at + 1 })} onOver={over} />
        ) : (
          <>
            <h1>Thank you.</h1>
            <p lang="hi" className="big">शुक्रिया। बस इतना ही था।</p>
            <p>That was all twelve. Please do not tell others what you heard until they have done it too.</p>
          </>
        )}
      </main>
    </div>
  )
}

function Questions({ busy, say, onStart }: { busy: boolean; say: string; onStart(hindi: boolean, first: boolean): void }) {
  const [hindi, setHindi] = useState<boolean | null>(null)
  const [first, setFirst] = useState<boolean | null>(null)
  const choice = (name: string, value: boolean | null, set: (v: boolean) => void) => (
    <>
      {[true, false].map((v) => (
        <label key={String(v)}><input type="radio" name={name} checked={value === v} onChange={() => set(v)} /> {v ? 'Yes' : 'No'} <span lang="hi" className="second">{v ? 'हाँ' : 'नहीं'}</span></label>
      ))}
    </>
  )
  return (
    <form className="stack-wide" onSubmit={(e) => { e.preventDefault(); if (hindi !== null && first !== null) onStart(hindi, first) }}>
      <h1>Twelve short lines. What feeling do you hear?</h1>
      <p lang="hi" className="big">बारह छोटी लाइनें। आवाज़ में कौन सा भाव है?</p>
      <p>It takes about three minutes. Turn your sound up, or use earphones. The voices are AI voices. We keep your guesses, not your name.</p>
      <fieldset className="days">
        <legend>Do you understand Hindi well? <span lang="hi" className="second">क्या आप हिंदी अच्छी तरह समझते हैं?</span></legend>
        {choice('hindi', hindi, setHindi)}
      </fieldset>
      <fieldset className="days">
        <legend>Is this your first time here? <span lang="hi" className="second">क्या आप पहली बार सुन रहे हैं?</span></legend>
        {choice('first', first, setFirst)}
      </fieldset>
      <button type="submit" className="button" disabled={busy || hindi === null || first === null}>Start <Icon name="next" /></button>
      {say && <Alert>{say}</Alert>}
    </form>
  )
}

function OneLine({ panel, seat, onDone, onOver }: { panel: string; seat: Seat; onDone(): void; onOver(why: string): void }) {
  const { playing, play } = usePlayer()
  const [plays, setPlays] = useState(0)
  const [open, setOpen] = useState(false)
  const [say, setSay] = useState('')
  const began = useRef(0)
  const { round, clip } = seat.rounds[seat.at]!

  useEffect(() => {
    // This clip and the next one are ready before they are needed.
    for (const r of seat.rounds.slice(seat.at, seat.at + 2)) loadFile(r.clip).catch(() => {})
  }, [seat])

  const listen = async () => {
    setSay('')
    try {
      await play(loadFile(clip).then((sound) => {
        setPlays((n) => n + 1)
        if (!began.current) {
          began.current = performance.now()
          setTimeout(() => setOpen(true), LISTEN_FIRST)
        }
        return sound
      }))
    } catch {
      setSay('The sound did not load. Check your connection and tap again.')
    }
  }
  const pick = useCallback(async (face: Face) => {
    setOpen(false)
    try {
      await api.listened(panel, { round, face, heardMs: performance.now() - began.current, person: seat.person })
      onDone()
    } catch (e) {
      if (e instanceof ApiFail && e.code === 'gone') return onOver('It has been a long time, so the test starts again here. Lines you have done are counted once.')
      setSay(e instanceof ApiFail && e.code !== 'offline' ? e.message : 'That guess did not arrive. Tap the face again.')
      setOpen(true)
    }
  }, [onDone, onOver, panel, round, seat.person])

  return (
    <>
      <p className="big" role="status">Line {seat.at + 1} of {seat.rounds.length}</p>
      <h1>Which feeling do you hear?</h1>
      <p lang="hi" className="big">आवाज़ में कौन सा भाव है?</p>
      <button type="button" className="button listen-play" disabled={!!playing || plays >= PLAYS} onClick={() => void listen()}>
        <Icon name={plays ? 'again' : 'play'} /> {plays === 0 ? 'Play the line' : plays < PLAYS ? 'Hear it once more' : 'Now pick a face'}
      </button>
      <FacePicker label="Which feeling do you hear?" locked={!open} onPick={(f) => void pick(f)} />
      <p className="hint">{plays === 0 ? 'The faces open when the line has started.' : 'Not sure? Pick the nearest one.'}</p>
      {say && <Alert>{say}</Alert>}
    </>
  )
}
