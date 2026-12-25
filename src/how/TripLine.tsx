import { useEffect, useState } from 'react'
import { STAGES } from './trip.ts'

/** Her line, always in sight at the foot of the page, in the state it has reached by now. */
export function TripLine() {
  const [at, setAt] = useState(0)
  useEffect(() => {
    const seen = new IntersectionObserver((all) => {
      for (const e of all) if (e.isIntersecting) setAt(STAGES.findIndex((s) => s.id === e.target.id))
    }, { rootMargin: '-50% 0px -50% 0px' })
    for (const s of STAGES) {
      const part = document.getElementById(s.id)
      if (part) seen.observe(part)
    }
    return () => seen.disconnect()
  }, [])
  const now = STAGES[at]!
  return (
    <div className="trip-line" data-as={now.as} aria-hidden="true">
      <div className="trip-boxes">{STAGES.map((s, i) => <i key={s.id} className={i <= at ? 'been' : ''} />)}</div>
      <span className="trip-name">{now.name}</span>
      <span key={now.lang + now.as} lang={now.lang} className="trip-words print">{now.line}</span>
    </div>
  )
}
