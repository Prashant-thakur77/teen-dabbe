import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { MOUTHS } from '../../shared/drawings.ts'
import type { Posed } from '../../shared/poses.ts'
import type { Face } from '../../shared/types.ts'
import { beatsIn, clip } from '../clips.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { MANGO } from '../site/mango.ts'
import { Performer } from '../stage/Performer.tsx'
import { FaceIcon, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { Band } from './Band.tsx'
import { BOXES, HERO, HERS } from './words.ts'
import './whole.css'

/** How long the last line hangs in the air before the page asks for the next story. */
const AFTER = 600
/** His elephant asks what it will eat now. This long a mango takes to come down. */
const DROP = 700
/** A line whose clip did not come still gets this long to be read. */
const READ = 1800
const BY = { en: 'MITHI + THATHA', hi: 'मीठी', ta: 'தாத்தா' }
/** The ink of a feeling, or of the resting label, and the place it spreads from. */
type Ink = { key: number; face: Face | null; x: number; y: number }
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The finished comic: four boxes in a row, played from the first line to the last. */
export function Whole({ poses, onAgain, children }: { poses: Record<string, Posed>; onAgain: () => void; children: React.ReactNode }) {
  const [on, setOn] = useState(-1)
  const [running, setRunning] = useState(false)
  const [heard, setHeard] = useState(false)
  const [fed, setFed] = useState(false)
  /** The ink that spreads now, over the one that was there before. */
  const [inks, setInks] = useState<Ink[]>([])
  const sheet = useRef<HTMLDivElement>(null)
  const { playing, play, stop } = usePlayer()
  const run = useRef(0)
  const make = useRef<HTMLAnchorElement>(null)
  const pressed = useRef(false)
  const box = BOXES[on]

  useEffect(() => () => { run.current++ }, [])
  // The button that was pressed has become a link. The keyboard stays where it was.
  useEffect(() => {
    if (heard && pressed.current) make.current?.focus({ preventScroll: true })
  }, [heard])

  const spread = (i: number) => {
    const all = sheet.current?.getBoundingClientRect()
    const from = sheet.current?.querySelectorAll('.whole-box')[Math.max(i, 0)]?.getBoundingClientRect()
    if (!all || !from) return
    const at = { x: from.x + from.width / 2 - all.x, y: from.y + from.height / 2 - all.y }
    setInks(([...was]) => [...was.slice(-1), { key: (was.at(-1)?.key ?? 0) + 1, face: BOXES[i]?.face ?? null, ...at }])
  }
  const say = async (i: number, mine: number) => {
    setOn(i)
    setFed(false)
    spread(i)
    try {
      const heard = await play(clip(BOXES[i]!.id))
      // Another sound was started on the page. It goes on, and the story stops here.
      if (!heard && mine === run.current) {
        run.current++
        setRunning(false)
        return false
      }
    } catch {
      await pause(READ)
    }
    return mine === run.current
  }
  const one = async (i: number) => {
    setRunning(false)
    await say(i, ++run.current)
  }
  const all = async () => {
    const mine = ++run.current
    setRunning(true)
    for (let i = 0; i < BOXES.length; i++) if (!(await say(i, mine))) return
    await pause(AFTER)
    if (mine !== run.current) return
    setOn(-1)
    spread(-1)
    setFed(true)
    await pause(DROP)
    if (mine !== run.current) return
    pressed.current = !!document.activeElement?.closest('.whole-in .row')
    setRunning(false)
    setHeard(true)
  }
  const halt = () => {
    run.current++
    stop()
    setRunning(false)
  }

  return (
    <div ref={sheet} className="label finale" data-step="last" data-face={box?.face}>
      <Rays />
      {inks.map(({ key, face, x, y }) => (
        <div key={key} className="spreads" data-face={face ?? undefined} style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties} aria-hidden="true"><Rays /></div>
      ))}
      <div className="whole-in">
        <h1 id="hero">{HERO}</h1>
        <h2>{fed ? 'The elephant got the mango.' : 'Three boxes from her, one from him.'}</h2>
        <ol className="whole-boxes">
          {BOXES.map((b, i) => {
            // Once it has its mango, the elephant dries its tears.
            const glad = fed && i === HERS
            const { drawing, mouth } = (!glad && poses[b.id]) || { drawing: b.drawing, mouth: MOUTHS[b.figure] }
            return (
              <li key={b.id} className={glad ? 'glad' : !box ? '' : on === i ? 'speaks' : i < on ? 'before' : 'behind'} style={{ '--i': i } as CSSProperties}>
                <button type="button" className="whole-box" data-face={b.face} aria-pressed={on === i} onClick={() => void one(i)}>
                  <span className="unseen">Play box {i + 1}{i === HERS ? ', from her grandfather' : ''}. {faceWord(b.face)}.</span>
                  <span className="whole-scene" aria-hidden="true">
                    <Rays />
                    <Sun />
                    <Performer printed drawing={drawing} mouth={mouth} face={glad ? 'laugh' : b.face} playing={on === i ? playing : null} />
                  </span>
                  <FaceIcon face={b.face} />
                </button>
                {glad && <span className="treat" aria-hidden="true"><Performer drawing={MANGO} face={null} playing={null} atOnce /></span>}
              </li>
            )
          })}
        </ol>
        <div className="whole-line">
          {box ? (
            <blockquote key={box.id} className={`acts print as-${box.face}`}>
              <SpokenLine line={box.line} lang="hi-IN" beats={beatsIn(box.id)} playing={playing} />
              <p className="second">{box.english}</p>
            </blockquote>
          ) : (
            <p className="lead slip">{heard ? 'Sit with a child. Three boxes, one line each, one feeling each. Then send the link to someone who loves them.' : 'Nobody wrote a word. Every feeling is in the voice.'}</p>
          )}
        </div>
        <div className="row">
          {heard && !running
            ? <a ref={make} className="button big" href="/make">Now make yours <Icon name="next" /></a>
            : <button type="button" className="button big" onClick={() => (running ? halt() : void all())}><Icon name={running ? 'stop' : 'play'} /> {running ? 'Stop' : 'Play the whole story'}</button>}
          {heard && !running && <button type="button" className="quiet" onClick={() => void all()}><Icon name="again" /> Play it again</button>}
          <button type="button" className="quiet" onClick={onAgain}>Guess again</button>
          {children}
        </div>
      </div>
      <div className="grass" aria-hidden="true" />
      <div className="label-band"><Band who={BY} over heard={BOXES.map((b) => b.face)} /></div>
    </div>
  )
}
