import { useState } from 'react'
import { judgeListening } from '../../shared/sure.ts'
import { asWritten, toWords, written } from '../../shared/words.ts'
import { Crayon } from '../stage/Crayon.tsx'
import { EAR_HERS, EAR_HIS } from './ears.ts'
import { LINE } from './trip.ts'

const TRY = [
  { name: 'The same words', text: LINE },
  { name: 'One word misheard', text: 'मेरा नाम कहाँ गया?' },
  { name: 'One word missing', text: 'मेरा आम गया?' },
  { name: 'Other spelling', text: 'मेरा आम कहां गया' },
  { name: 'Nothing', text: '' },
]

/** Two ears at the edges of the page, and out of each comes a strip with what it heard. The rule is the one the app uses. */
export function TwoEars() {
  const [second, setSecond] = useState(TRY[1]!.text)
  const { sure, apart } = judgeListening({ text: LINE }, { text: second }, 'hi-IN', 2)
  return (
    <div className="ears">
      <div className="ear-left" aria-hidden="true"><Crayon picture={EAR_HERS} /></div>
      <div className="ear-right" aria-hidden="true"><Crayon picture={EAR_HIS} /></div>
      <Heard by="First ear, told it is Hindi" text={LINE} off={apart.flatMap(([a]) => a)} />
      <Heard by="Second ear, told nothing" text={second} off={apart.flatMap(([, b]) => b)} />
      <div className="ears-try">
        <label>
          <b>Be the second ear</b>
          <input lang="hi" value={second} maxLength={60} placeholder="Nothing heard" onChange={(e) => setSecond(e.target.value)} />
        </label>
        <div className="chips" role="group" aria-label="What the second ear heard">
          {TRY.map((t) => <button key={t.name} type="button" aria-pressed={second === t.text} onClick={() => setSecond(t.text)}>{t.name}</button>)}
        </div>
        <p className={`verdict ${sure ? 'yes' : 'no'}`} role="status">
          {sure ? 'They agree. Her line goes on, and she is not asked anything.'
            : <>The first ear has <Words of={asWritten(apart.flatMap(([a]) => a), LINE)} />, the second has <Words of={asWritten(apart.flatMap(([, b]) => b), second)} />. The page marks it. A grown-up says yes, types the line, or lets her own recording play.</>}
        </p>
      </div>
    </div>
  )
}

/** A word the other ear does not have falls out of the line. */
function Heard({ by, text, off }: { by: string; text: string; off: string[] }) {
  const fallen = new Set(off.flatMap(toWords))
  return (
    <p className="heard">
      <b>{by}</b>
      <span lang="hi" className={text.length > 24 ? 'long' : undefined} style={{ '--long': Math.min(24, Math.max(text.length, 9)) } as React.CSSProperties}>
        {written(text).flatMap((w, i) => [i > 0 && ' ', <span key={i} className={toWords(w).some((x) => fallen.has(x)) ? 'off' : undefined}>{w}</span>])}
        {!text.trim() && <i lang="en">nothing</i>}
      </span>
    </p>
  )
}

const Words = ({ of }: { of: string[] }) => (of.length ? <b lang="hi">{of.join(' ')}</b> : <b>nothing there</b>)
