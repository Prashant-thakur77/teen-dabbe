import { Fragment, useState } from 'react'
import { Crayon } from '../stage/Crayon.tsx'
import { Icon } from '../ui/icons.tsx'
import { HEADS } from './heads.ts'

type Has = 'yes' | 'later' | 'no'
/** What there is in a comic, who gets it, and what happens to it. Every line is checked against the server's code. */
const ROWS: [what: string, has: [you: Has, him: Has, us: Has, nobody: Has], when: string, then: string][] = [
  ['Her drawing', ['yes', 'yes', 'yes', 'no'], '', 'It is in the comic and goes when the comic goes.'],
  ['The recording of her line', ['no', 'no', 'no', 'yes'], '', 'Two hearings turn it into words, and we keep no copy. Only if you let a real recording play in a box does it stay in the comic.'],
  ['The words', ['yes', 'later', 'yes', 'no'], 'after his guess', 'Before that, they stay on the server. A label tells him if the line is a translation.'],
  ['The face she picked', ['yes', 'later', 'yes', 'no'], 'after his guess', 'Reading the source of the page does not help him.'],
  ['His guesses and his box', ['yes', 'yes', 'yes', 'no'], '', 'She has to guess his face too, before she sees it.'],
  ['Your names', ['yes', 'yes', 'no', 'no'], '', 'They travel inside the link itself. We never get them.'],
  ['The count', ['later', 'later', 'later', 'no'], 'if you tick the box', 'Then everybody can see it: which feeling was meant, which was heard, in which language and voice, and how many words were off. Never the words, the drawing or a name. Delete the comic yourself and the count forgets it too.'],
]
const WHO = [['you', 'You'], ['nana', 'Her grandfather'], ['us', 'Our server'], ['nobody', 'Nobody']] as const

/** Four heads across the top, and a stamp wherever a thing is held. A half-inked stamp waits for something. */
export function WhoGets() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <table className="who-gets">
      <thead>
        <tr>
          <td />
          {WHO.map(([id, name]) => <th scope="col" key={id}><Crayon picture={HEADS[id]} /><span>{name}</span></th>)}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(([what, has, when, then], r) => (
          <Fragment key={what}>
            <tr className={open === what ? 'on' : ''}>
              <th scope="row">
                <button type="button" aria-expanded={open === what} aria-controls={`gets-${r}`} onClick={() => setOpen(open === what ? null : what)}>{what} <Icon name="next" /></button>
              </th>
              {has.map((h, i) => (
                <td key={WHO[i]![0]}>
                  {h !== 'no' && <span className={`ink-stamp ${h}`} style={{ '--turn': `${((r * 7 + i * 5) % 9) - 4}deg` } as React.CSSProperties} aria-hidden="true"><Icon name="yes" /></span>}
                  <span className="unseen">{h === 'yes' ? 'yes' : h === 'later' ? when : 'no'}</span>
                </td>
              ))}
            </tr>
            <tr className="who-then" id={`gets-${r}`} hidden={open !== what}>
              <td colSpan={5}>{when && <b>{when[0]!.toUpperCase() + when.slice(1)}. </b>}{then}</td>
            </tr>
          </Fragment>
        ))}
      </tbody>
    </table>
  )
}

export const StampKey = () => (
  <p className="stamp-key"><span><span className="ink-stamp yes" aria-hidden="true"><Icon name="yes" /></span> has it</span> <span><span className="ink-stamp later" aria-hidden="true"><Icon name="yes" /></span> after his guess, or only if you say so</span></p>
)
