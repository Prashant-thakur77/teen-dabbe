import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MOMENTS } from '../../shared/moments.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { REPO } from '../../shared/repo.ts'
import { FIGURES } from '../how/helpers.ts'
import { Crayon, type Picture } from '../stage/Crayon.tsx'
import { Icon } from '../ui/icons.tsx'
import { lessMotion } from '../ui/motion.ts'
import { useSeen } from '../ui/useSeen.ts'
import { SLIPS } from './slip.ts'

/** From the first box to the last, however many there are. */
const TRIP_MS = 2400
/** On a box they stand without their floor. */
const ON_BOX: Record<string, Picture> = Object.fromEntries(Object.entries(FIGURES).map(([who, p]) => [who, { ...p, floor: [p.ground, p.h] }]))

/** One matchbox for each step, in the order they run and tied together by a line. A strip of paper goes through them. The models that rest lie below, shut. */
export function Wires() {
  const [at, setAt] = useState(2)
  const [run, setRun] = useState(0)
  const [boxes, seen] = useSeen<HTMLDivElement>(0.3)
  /** Who picks a moment wants to see it, wherever the boxes stand on the screen. */
  const [asked, setAsked] = useState(false)
  const now = MOMENTS[at]!
  const of = (id: string) => PRODUCTS.find((p) => p.id === id)!
  const resting = PRODUCTS.filter((p) => !now.calls.some((c) => c.to === p.id))
  const { step, slip } = useTrip(now.id, now.calls.length, run, seen || asked)
  const inside = step % 2 === 1 ? (step - 1) / 2 : -1
  return (
    <div className="wires">
      <div className="wires-when" role="group" aria-label="What happens">
        {MOMENTS.map((m, i) => <button key={m.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setAsked(true) }}>{m.when}</button>)}
      </div>
      <div className="wires-now" ref={boxes} role="status">
        <div key={now.id} className="wires-stage">
          <Strip box={Math.min(step >> 1, now.calls.length - 1)} inside={inside >= 0} slip={slip} />
          <ol className="wires-run">
            {now.calls.map((c, i) => {
              const p = of(c.to), at = of(c.by ?? c.to), who = at.who[0]!
              return (
                <li key={i} data-who={who} className={i === inside ? 'busy' : undefined} style={{ '--turn': i } as React.CSSProperties}>
                  {i > 0 && <svg className="wire" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 16C14 2 24 2 34 15s22 14 32 1 22-12 34-1" /></svg>}
                  <div className="matchbox"><i aria-hidden="true">{i + 1}</i><b><Crayon picture={ON_BOX[who]!} share={0.1} /><span>{p.product}</span>{c.times && <em>{c.times} calls</em>}</b></div>
                  <p>{c.does[0]!.toUpperCase() + c.does.slice(1)}{c.does.endsWith('?') ? '' : '.'} <a href={`${REPO}/blob/main/${at.file}#L${at.line}`}><code>{at.file.split('/')[0]}/<wbr />{`${at.file.split('/').slice(1).join('/')}:${at.line}`}</code></a></p>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
      <div className="wires-rest">
        <p>Shut this time</p>
        <ul>{resting.map((p) => <li key={p.id}>{p.product}</li>)}</ul>
      </div>
      <div className="wires-foot">
        <p className="wires-or">{now.or}</p>
        <button type="button" className="quiet wires-again" onClick={() => setRun(run + 1)}><Icon name="again" /> Send it through again</button>
      </div>
    </div>
  )
}

/** Above a box, in the box, above the next one. After the last box it comes up again and stays. */
function useTrip(id: string, calls: number, run: number, seen: boolean) {
  const last = calls * 2
  const [step, setStep] = useState(last)
  useEffect(() => {
    if (lessMotion() || !seen) return setStep(lessMotion() ? last : 0)
    setStep(0)
    let n = 0
    const timer = setInterval(() => { setStep(++n); if (n >= last) clearInterval(timer) }, TRIP_MS / (last + 1))
    return () => clearInterval(timer)
  }, [id, last, run, seen])
  const upTo = Math.min(step, last)
  return { step: upTo, slip: SLIPS[id]![upTo >> 1]! }
}

function Strip({ box, inside, slip }: { box: number; inside: boolean; slip: (typeof SLIPS)[string][number] }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [place, setPlace] = useState({ x: 0, y: 0, w: 0, h: 0, own: 0, room: 0 })
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      const to = el.parentElement!.querySelectorAll<HTMLElement>('.matchbox')[box]!
      const li = to.parentElement!
      const row = li.parentElement!
      setPlace({ x: row.offsetLeft + li.offsetLeft + to.offsetLeft, y: row.offsetTop + li.offsetTop + to.offsetTop, w: to.offsetWidth, h: to.offsetHeight, own: el.offsetWidth, room: el.parentElement!.clientWidth })
    }
    measure()
    const room = new ResizeObserver(measure)
    room.observe(el.parentElement!)
    // The slip itself too: its width changes with its words and when the letters load.
    room.observe(el)
    return () => room.disconnect()
  }, [box, slip.text])
  const { own } = place
  // The last box of a full row stands at the edge, and a long line must not stick out.
  const over = Math.min(place.x, Math.max(0, place.room - own))
  const to = inside ? { translate: `${place.x + (place.w - own) / 2}px ${place.y + place.h * 0.35}px`, scale: '.4' } : { translate: `${over}px calc(${place.y}px - 100% - 12px)`, scale: '1' }
  return <p ref={ref} aria-hidden="true" lang={slip.lang} className={`strip-line print${slip.as ? ' angry' : ''}${slip.lit ? ' lit' : ''}`} style={to}>{slip.text}</p>
}
