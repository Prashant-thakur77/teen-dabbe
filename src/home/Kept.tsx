import { Crayon } from '../stage/Crayon.tsx'
import { useSeen } from '../ui/useSeen.ts'
import { INSIDE } from './inside.ts'

/** What the page keeps, and what it does not. Each line is true of the code, and /families says it at length. */
const BOXES = [
  { of: 'voice', name: 'Her voice', says: 'Written down, and we keep no copy. A recording stays only if you choose to let it play in a box.', more: { href: '/families#keeps', name: 'What Sarvam may keep' } },
  { of: 'comic', name: 'Her comic', says: 'Only the link opens it, and it ends by itself on the day you pick.' },
  { of: 'answer', name: 'The answer', says: 'The server keeps the face shut away until he has guessed. Not even the source of the page tells.' },
  { of: 'words', name: 'Her words', says: 'Kept as she said them. Nobody corrects them, and there is no score.' },
] as const

/** Four boxes seen from above. Their sleeves are pushed down, and the one over the answer gets stuck. */
export function Kept() {
  const [ref, seen] = useSeen<HTMLUListElement>(0.35)
  return (
    <section className="kept" aria-labelledby="kept">
      <h2 id="kept">What stays hers</h2>
      <ul className={seen ? 'open' : ''} ref={ref}>
        {BOXES.map((b, i) => (
          <li key={b.of} className={`of-${b.of}`} style={{ '--i': i } as React.CSSProperties}>
            <div className="kept-box">
              <div className="kept-tray">
                <Crayon picture={INSIDE[b.of]} wait={i * 120 + 300} />
                {b.of === 'comic' && <span className="kept-tag">1, 7 or 30 days</span>}
                {b.of === 'words' && <span className="kept-slip print" lang="hi">मेरा आम कहाँ गया?</span>}
                <span className="kept-lid" />
              </div>
              {b.of === 'answer' && <span className="kept-peek"><Crayon picture={INSIDE.peek} wait={700} /></span>}
            </div>
            <h3>{b.name}</h3>
            <p>{b.says}{'more' in b && <> <a href={b.more.href}>{b.more.name}</a></>}</p>
          </li>
        ))}
      </ul>
      <a className="second-way" href="/families">Everything a parent asks</a>
    </section>
  )
}
