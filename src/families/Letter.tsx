import { useId, useState } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { Performer } from '../stage/Performer.tsx'
import { en } from '../text/en.ts'
import { Icon } from '../ui/icons.tsx'
import { Postage } from '../ui/Postage.tsx'

const LIVES = [1, 7, 30] as const
const FAR = 32
const later = (days: number) => new Date(Date.now() + days * 86_400_000)
const long = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
const month = new Intl.DateTimeFormat('en-IN', { month: 'short' })

/** A letter with an end date. The visitor picks the date, looks ahead, and sees what is left of it. */
export function Letter() {
  const [days, setDays] = useState<(typeof LIVES)[number]>(7)
  const [ahead, setAhead] = useState(0)
  const [torn, setTorn] = useState(false)
  const [fresh, setFresh] = useState(true)
  const look = useId()
  const gone = torn || ahead >= days
  const ends = later(days)
  return (
    <div className="letter-desk">
      <article className={`letter${gone ? ' gone' : ''}`} aria-label="An example of a private comic">
        <i className="letter-flap" aria-hidden="true" />
        <div className="letter-top">
          <dl>
            <div><dt>From</dt><dd>Mithi</dd></div>
            <div><dt>To</dt><dd>Whoever gets this link</dd></div>
          </dl>
          <Postage drawing={DRAWINGS.king} mouth={MOUTHS.king} mark={days} first={fresh}>
            <text x="80" y="58">ends</text><text x="80" y="92" className="day">{ends.getDate()}</text><text x="80" y="116">{month.format(ends)}</text>
          </Postage>
        </div>
        {gone
          ? <p className="letter-end">{en.ended}</p>
          : (
            <ol className="letter-boxes" aria-hidden="true">
              {(['king', 'cat', 'elephant'] as const).map((of) => <li key={of}><Performer drawing={DRAWINGS[of]} mouth={MOUTHS[of]} face={null} playing={null} /></li>)}
              <li className="empty">4</li>
            </ol>
          )}
      </article>
      <div className="letter-tools" data-keep>
        <fieldset className="letter-days">
          <legend>The link lives</legend>
          {LIVES.map((d) => (
            <label key={d}><input type="radio" name="lives" checked={days === d} onChange={() => { setDays(d); setFresh(false); setTorn(false) }} /><span>{d === 1 ? '1 day' : `${d} days`}</span></label>
          ))}
        </fieldset>
        <div className="letter-ahead">
          <label htmlFor={look}>Look ahead</label>
          <input id={look} type="range" min={0} max={FAR} value={ahead} aria-valuetext={long.format(later(ahead))} onChange={(e) => { setAhead(Number(e.target.value)); setTorn(false) }} style={{ '--upto': `${(days / FAR) * 100}%` } as React.CSSProperties} />
        </div>
        <p className="letter-says" role="status">
          <b>{ahead === 0 ? 'Today' : long.format(later(ahead))}.</b>{' '}
          {torn ? 'You deleted it. The link shows one sentence, and there is nothing behind it any more.'
            : gone ? 'It has deleted itself. The link shows one sentence, and there is nothing behind it any more.'
            : 'The link opens the comic.'}
        </p>
        {!gone && <button type="button" className="quiet" onClick={() => setTorn(true)}><Icon name="bin" /> Delete it now</button>}
        {gone && <button type="button" className="quiet" onClick={() => { setTorn(false); setAhead(0) }}><Icon name="again" /> Back to today</button>}
      </div>
    </div>
  )
}
