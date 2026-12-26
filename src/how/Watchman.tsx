import { useEffect, useState, type ReactNode } from 'react'
import { Crayon } from '../stage/Crayon.tsx'
import { Icon } from '../ui/icons.tsx'
import { GUARD, STICK } from './helpers.ts'

export type Case = { line: string; means: string; became?: string; pass: boolean; why: string }

/** Would you let it through? Four written cases, and what the watchman is there to do with each. */
export function Watchman({ cases, pass, stop, border = false, children }: { cases: Case[]; pass: string; stop: string; /** He stands between two languages: her line on one side, what became of it on the other. */ border?: boolean; children?: ReactNode }) {
  const [at, setAt] = useState(0)
  const [said, setSaid] = useState<boolean | null>(null)
  const now = cases[at]!
  const over = at === cases.length - 1
  /** He does what the visitor says. If that was wrong, he thinks again a moment later. */
  const [stick, setStick] = useState<'up' | 'down' | 'still'>('still')
  useEffect(() => {
    if (said === null) return setStick('still')
    setStick(said ? 'up' : 'down')
    const again = setTimeout(() => setStick(now.pass ? 'up' : 'down'), 750)
    return () => clearTimeout(again)
  }, [said, now.pass])
  return (
    <div className={border ? 'border-post' : 'desk watch-desk'} data-keep>
      <div className="guard" data-stick={stick} aria-hidden="true"><Crayon picture={GUARD} /><Crayon picture={STICK} /></div>
      <p className="watch-count">Line {at + 1} of {cases.length}</p>
      <blockquote>
        <div className="watch-said">
          <p lang="hi" className="watch-line">{now.line}</p>
          <p className="second">{now.means}</p>
        </div>
        {now.became && <p className="watch-became"><b>The translation says</b> {now.became}</p>}
      </blockquote>
      {said === null ? (
        <div className="watch-acts row">
          <button type="button" className="button" onClick={() => setSaid(true)}><Icon name="yes" /> {pass}</button>
          <button type="button" className="quiet" onClick={() => setSaid(false)}>{stop}</button>
        </div>
      ) : (
        <div className="watch-acts">
          <p className={`verdict ${now.pass ? 'yes' : 'no'}`} role="status">{said === now.pass ? 'Yes. ' : 'No. '}{now.why}</p>
          <button type="button" className="quiet" onClick={() => { setAt(over ? 0 : at + 1); setSaid(null) }}><Icon name={over ? 'again' : 'next'} /> {over ? 'From the start' : 'Another one'}</button>
        </div>
      )}
      {children}
    </div>
  )
}
