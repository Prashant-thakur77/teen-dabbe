import { useState } from 'react'
import { Icon } from '../ui/icons.tsx'

export type Case = { line: string; means: string; became?: string; pass: boolean; why: string }

/** Would you let it through? Four written cases, and what the watchman is there to do with each. */
export function Watchman({ cases, pass, stop }: { cases: Case[]; pass: string; stop: string }) {
  const [at, setAt] = useState(0)
  const [said, setSaid] = useState<boolean | null>(null)
  const now = cases[at]!
  const over = at === cases.length - 1
  return (
    <div className="desk watch-desk">
      <p className="watch-count">{at + 1} of {cases.length}</p>
      <blockquote>
        <p lang="hi" className="watch-line">{now.line}</p>
        <p className="second">{now.means}</p>
        {now.became && <p className="watch-became"><b>The translation says</b> {now.became}</p>}
      </blockquote>
      {said === null ? (
        <div className="row">
          <button type="button" className="button" onClick={() => setSaid(true)}><Icon name="yes" /> {pass}</button>
          <button type="button" className="quiet" onClick={() => setSaid(false)}>{stop}</button>
        </div>
      ) : (
        <>
          <p className={`verdict ${now.pass ? 'yes' : 'no'}`} role="status">{said === now.pass ? 'Yes. ' : 'No. '}{now.why}</p>
          <button type="button" className="quiet" onClick={() => { setAt(over ? 0 : at + 1); setSaid(null) }}><Icon name={over ? 'again' : 'next'} /> {over ? 'From the start' : 'Another one'}</button>
        </>
      )}
    </div>
  )
}
