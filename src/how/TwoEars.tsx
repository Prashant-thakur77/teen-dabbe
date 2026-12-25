import { useState } from 'react'
import { judgeListening } from '../../shared/sure.ts'
import { LINE } from './trip.ts'

const TRY = [
  { name: 'The same words', text: LINE },
  { name: 'One word misheard', text: 'मेरा नाम कहाँ गया?' },
  { name: 'One word missing', text: 'मेरा आम गया?' },
  { name: 'Other spelling', text: 'मेरा आम कहां गया' },
  { name: 'Nothing', text: '' },
]

/** The rule the app uses, run here on whatever the visitor writes. */
export function TwoEars() {
  const [second, setSecond] = useState(TRY[1]!.text)
  const { sure, apart } = judgeListening({ text: LINE }, { text: second }, 'hi-IN', 2)
  return (
    <div className="desk ears-desk">
      <p className="ear"><b>First ear, told it is Hindi</b><span lang="hi" className="print">{LINE}</span></p>
      <label className="ear">
        <b>Second ear, told nothing. Be this one</b>
        <input lang="hi" value={second} maxLength={80} placeholder="Nothing heard" onChange={(e) => setSecond(e.target.value)} />
      </label>
      <div className="chips" role="group" aria-label="What the second ear heard">
        {TRY.map((t) => <button key={t.name} type="button" aria-pressed={second === t.text} onClick={() => setSecond(t.text)}>{t.name}</button>)}
      </div>
      <p className={`verdict ${sure ? 'yes' : 'no'}`} role="status">
        {sure ? 'They agree. Her line goes on, and she is not asked anything.'
          : <>The first ear has <Words of={apart.flatMap(([a]) => a)} />, the second has <Words of={apart.flatMap(([, b]) => b)} />. The page marks it. A grown-up says yes, types the line, or lets her own recording play.</>}
      </p>
    </div>
  )
}

const Words = ({ of }: { of: string[] }) => (of.length ? <b lang="hi">{of.join(' ')}</b> : <b>nothing there</b>)
