import { useState } from 'react'
import { STANDS } from '../../shared/voices.ts'
import { Performer } from '../stage/Performer.tsx'
import './no-copies.css'

const FOUR = [STANDS.raja, STANDS.billi, STANDS.dost, STANDS.daadi]

/** The box holds four ready-made voices. A tape with a child on it can be thrown at it, and comes back every time. */
export function NoCopies() {
  const [throws, setThrows] = useState(0)
  return (
    <div className="no-copies">
      <div className="voice-box" aria-hidden="true">
        {FOUR.map((v) => <div key={v.name} className="voice-in"><Performer printed drawing={v.drawing} mouth={v.mouth} face={null} playing={null} /></div>)}
        <p key={throws} className={throws ? 'hit' : ''}>Four ready-made voices</p>
      </div>
      <button type="button" className="cassette" aria-describedby="tape-says" onClick={() => setThrows(throws + 1)}>
        <svg key={throws} className={throws ? 'thrown' : ''} viewBox="0 0 300 190" aria-hidden="true">
          <rect x="5" y="5" width="290" height="180" rx="12" fill="var(--red)" />
          <rect x="26" y="24" width="248" height="106" rx="5" fill="var(--paper)" />
          <path d="M42 48h216M42 64h216" />
          <rect x="70" y="78" width="160" height="40" rx="20" fill="var(--navy)" />
          <circle cx="96" cy="98" r="13" fill="var(--paper)" /><circle cx="204" cy="98" r="13" fill="var(--paper)" />
          <path d="M66 185l14-36h140l14 36" fill="var(--orange)" />
        </svg>
        <span>A recording of your child</span>
      </button>
      <p id="tape-says" role="status">{throws ? 'It comes back. No recording of a person is ever given to a model that makes speech.' : 'Tap the tape and try to put it in.'}</p>
    </div>
  )
}
