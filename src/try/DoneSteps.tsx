import { stepsDone } from '../keep.ts'
import { useSeen } from '../ui/useSeen.ts'

const STEPS = [
  { name: 'Guess a feeling', href: '/?try' },
  { name: 'Be the grandfather', href: '#step-2' },
  { name: 'Make your own', href: '/make?curtain' },
] as const

/** The king's three boxes at the end of the page. A step that was done here has a tick in crayon, and one that was not leads to it. */
export function DoneSteps() {
  const done = stepsDone()
  const [ref, seen] = useSeen<HTMLOListElement>(0.6)
  return (
    <ol ref={ref} className={`done-steps${seen ? '' : ' unseen-yet'}`} aria-label="Your three steps">
      {STEPS.map((s, i) => (
        <li key={s.name}>
          {done.includes(i + 1)
            ? <span className="done-box ticked"><span aria-hidden="true">{i + 1}</span><span className="unseen">{s.name}, done</span><svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength={1} d="M14 54c9 7 17 17 25 31C49 58 66 32 92 12" /></svg></span>
            : <a className="done-box" href={s.href}>{i + 1}<span className="unseen">. {s.name}</span></a>}
        </li>
      ))}
    </ol>
  )
}
