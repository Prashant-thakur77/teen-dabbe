import { useMemo, useState } from 'react'
import { firstOn, WEEKS, weeksFrom } from '../../shared/weekly.ts'
import { Pick, SUNDAY_EVENING } from './Pick.tsx'

const long = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
const month = new Intl.DateTimeFormat('en-IN', { month: 'short' })

/** A year of story evenings as small boxes, hers and his in turn. The dates are the real ones. */
export function Year() {
  const [when, setWhen] = useState(SUNDAY_EVENING)
  const [at, setAt] = useState(0)
  const weeks = useMemo(() => {
    const first = firstOn(when.day, when.time, new Date())
    return first ? weeksFrom(first) : []
  }, [when])
  const shown = weeks[at]
  return (
    <section className="year" aria-labelledby="year">
      <div className="year-words">
        <h2 id="year">Call home more</h2>
        <p className="lead">Pick a day. Your own calendar brings it up each week, and a five-year-old wants to know how her story goes on.</p>
        <Pick when={when} onWhen={setWhen} />
      </div>
      <div className="year-boxes">
        <ol aria-hidden="true" key={when.day}>
          {weeks.map((d, i) => (
            <li key={i} className={`${i % 2 ? 'his' : 'hers'}${i === at ? ' open' : ''}`} style={{ '--i': i } as React.CSSProperties} onPointerEnter={(e) => e.pointerType === 'mouse' && setAt(i)} onClick={() => setAt(i)}>
              {(i === 0 || d.getMonth() !== weeks[i - 1]!.getMonth()) && <small>{month.format(d)}</small>}
              <b>{d.getDate()}</b>
            </li>
          ))}
        </ol>
        {shown && <p className="year-says"><b>{long.format(shown)}.</b> {at === 0 ? 'The first one. She begins.' : at === WEEKS - 1 ? 'The last one. Then the reminder stops by itself.' : at % 2 ? 'He begins, and she draws box four.' : 'She begins, and he draws box four.'}</p>}
      </div>
    </section>
  )
}
