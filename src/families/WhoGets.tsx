import { Fragment, useState } from 'react'
import { Crayon } from '../stage/Crayon.tsx'
import { Icon } from '../ui/icons.tsx'
import { HEADS } from './heads.ts'
import { Thing } from './Thing.tsx'
import type { How, What } from './things.ts'

type Has = How | 'no'
/** What there is in a comic, who gets it, and what happens to it. Every line is checked against the server's code. */
const ROWS: [of: What | [What, What, What, What], what: string, has: [you: Has, him: Has, us: Has, sarvam: Has], when: string, then: string][] = [
  ['drawing', 'Her drawing', ['yes', 'yes', 'yes', 'no'], '', 'It is in the comic and goes when the comic goes.'],
  ['tape', 'The recording of her line', ['no', 'no', 'gone', 'yes'], 'unless you let it play in a box', 'Sarvam hears it twice and turns it into words. We keep no copy. How long Sarvam keeps it stands below. Only if you let a real recording play in a box does it stay in the comic.'],
  ['words', 'The words', ['yes', 'later', 'yes', 'yes'], 'after his guess', 'Before that, he does not get them. Sarvam checks, translates and speaks them. A label tells him if the line is a translation.'],
  ['face', 'The face she picked', ['yes', 'later', 'yes', 'yes'], 'after his guess', 'Sarvam gets the feeling with the line, so that the voice can say it that way. Reading the source of the page does not help him.'],
  [['guesses', 'guesses', 'guesses', 'words'], 'His guesses and his box', ['yes', 'yes', 'yes', 'yes'], '', 'She has to guess his face too, before she sees it. Only his line and his face go to Sarvam, not his drawing and not his guesses.'],
  ['names', 'Your names', ['yes', 'yes', 'no', 'no'], '', 'They travel inside the link itself. We never get them.'],
  [['words', 'words', 'tape', 'tape'], 'What you say with the link', ['yes', 'yes', 'gone', 'yes'], '', 'Only if you want to. Sarvam writes it down in his language, and it goes out in your own message with the link. We keep neither the voice nor the words.'],
  ['count', 'The count', ['ask', 'ask', 'ask', 'no'], 'if you tick the box', 'Then everybody can see it: which feeling was meant, which was heard, in which language and voice, when, and how many words were off. Never the words, the drawing or a name. Delete the comic yourself and the count forgets it too.'],
]
const WHO = [['you', 'You'], ['nana', 'Her grandfather'], ['us', 'Our server'], ['sarvam', 'Sarvam']] as const

/** Four heads across the top, and under each of them the things they hold. */
export function WhoGets() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <table className="who-gets">
      <thead>
        <tr>
          <td />
          {WHO.map(([id, name]) => <th scope="col" key={id}><Crayon picture={HEADS[id]} /><span>{id === 'nana' ? <><span className="long">{name}</span><span className="short">Him</span></> : name}</span></th>)}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(([of, what, has, when, then], r) => (
          <Fragment key={what}>
            <tr className={open === what ? 'on' : ''}>
              <th scope="row">
                <button type="button" aria-expanded={open === what} aria-controls={`gets-${r}`} onClick={() => setOpen(open === what ? null : what)}>{what} <Icon name="next" /></button>
              </th>
              {has.map((h, i) => (
                <td key={WHO[i]![0]}>
                  {h !== 'no' && <span style={{ '--turn': `${((r * 7 + i * 5) % 9) - 4}deg` } as React.CSSProperties}><Thing what={typeof of === 'string' ? of : of[i]!} how={h} /></span>}
                  <span className="unseen">{h === 'gone' ? 'not kept' : h === 'yes' || h === 'no' ? h : when}</span>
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
  <p className="stamp-key"><span><Thing what="face" how="later" /> closed until he has guessed</span> <span><Thing what="count" how="ask" /> only if you tick the box</span></p>
)
