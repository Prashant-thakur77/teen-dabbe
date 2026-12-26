import { useMemo, useState } from 'react'
import { MITHI } from '../../shared/mithi.ts'
import { NANA } from '../../shared/nana.ts'
import { firstOn, WEEKS, weeksFrom } from '../../shared/weekly.ts'
import { Performer } from '../stage/Performer.tsx'
import { Pick, SUNDAY_EVENING } from './Pick.tsx'

const long = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
const month = new Intl.DateTimeFormat('en-IN', { month: 'short' })
const day = new Intl.DateTimeFormat('en-IN', { weekday: 'long' })
/** The fourth of January 1970 was a Sunday. */
const named = (d: number) => day.format(new Date(1970, 0, 4 + d))

/** A year of story evenings, four rows of thirteen boxes: a crayon dot of hers, then one of his. The dates are the real ones. */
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
      <h2 id="year">Call home every <span key={when.day}>{named(when.day)}</span></h2>
      <div className="year-top">
        <p className="lead">Your own calendar brings it up each week, and a <span className="nowrap">five-year-old</span> wants to know how her story goes on.</p>
        <p className="year-key" aria-hidden="true"><span className="hers"><i className="dot" />She begins</span> <span className="his"><i className="dot" />He begins</span></p>
      </div>
      <ol className="year-boxes" aria-hidden="true" key={when.day}>
        {weeks.map((d, i) => (
          <li key={i} className={`${i % 2 ? 'his' : 'hers'}${i === at ? ' open' : ''}`} style={{ '--i': i } as React.CSSProperties} onPointerEnter={(e) => e.pointerType === 'mouse' && setAt(i)} onClick={() => setAt(i)}>
            <b>{d.getDate()}</b>
            {(i === 0 || d.getMonth() !== weeks[i - 1]!.getMonth()) && <small>{month.format(d)}</small>}
            {i === at ? <span className="year-who"><Performer tiny drawing={i % 2 ? NANA : MITHI} face={null} playing={null} /></span> : <i className="dot" />}
          </li>
        ))}
      </ol>
      {shown && <p className="year-says"><b>{long.format(shown)}.</b> {at === 0 ? 'The first one. She begins.' : at === WEEKS - 1 ? 'The last one. Then the reminder stops by itself.' : at % 2 ? 'He begins, and she draws box four.' : 'She begins, and he draws box four.'}</p>}
      <Pick when={when} onWhen={setWhen} />
    </section>
  )
}
