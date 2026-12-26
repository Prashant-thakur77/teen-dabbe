import { useState, type FormEvent } from 'react'
import { api } from '../api.ts'
import { FIGURES } from '../how/helpers.ts'
import { Crayon, type Picture } from '../stage/Crayon.tsx'

/** The ear, without the ground it stands on elsewhere. */
const EAR: Picture = { ...FIGURES.Kaan!, ground: 'transparent', floor: ['transparent', 720] }

/** The page for builders ends with the ear, who writes down what somebody types, in Hindi letters. */
export function EarWrites() {
  const [typed, setTyped] = useState('mera aam')
  const [written, setWritten] = useState<string | null>(null)
  const [state, setState] = useState<'still' | 'writing' | 'failed'>('still')
  const write = async (e: FormEvent) => {
    e.preventDefault()
    if (!typed.trim() || state === 'writing') return
    setState('writing')
    try {
      setWritten((await api.letters(typed.trim(), 'hi-IN')).line.replace(/।$/, ''))
      setState('still')
    } catch {
      setState('failed')
    }
  }
  return (
    <div className="foot-meadow">
      <div className="foot-who w-ear plays">
        <form className="foot-asks" onSubmit={(e) => void write(e)}>
          <label htmlFor="ear-word">Type two words of Hindi in English letters</label>
          <div className="ear-line">
            <input id="ear-word" value={typed} maxLength={24} autoComplete="off" spellCheck={false} onChange={(e) => setTyped(e.target.value)} />
            <button type="submit" className="button" disabled={state === 'writing'}>Write it</button>
          </div>
          <p className="ear-wrote" role="status">
            {state === 'writing' ? 'The ear is writing.' : state === 'failed' ? 'That did not work. Try once more.' : written ? <b lang="hi" key={written}>{written}</b> : 'Sarvam Transliterate turns them into Hindi letters.'}
          </p>
        </form>
        <span className={`foot-figure${state === 'writing' ? ' writes' : ''}`} aria-hidden="true"><Crayon picture={EAR} share={0.2} /></span>
      </div>
    </div>
  )
}
