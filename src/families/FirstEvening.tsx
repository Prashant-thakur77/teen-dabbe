import { useState } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { KINGS } from '../../shared/poses.ts'
import { Performer } from '../stage/Performer.tsx'

const ANSWERS = [
  { say: 'And then?', on: true, so: 'She picks up a crayon. The page has the same habit: when she is stuck, it asks one question about her own story, and tells none of it.' },
  { say: 'His mango is gone!', on: true, so: 'You said it back to her. Now she knows somebody listened, and there is room for what comes next.' },
  { say: 'That is not how a king looks.', on: false, so: 'Now she is drawing for you, not for the king. The page never corrects a picture. It never corrects a word either.' },
  { say: 'What do we learn from this?', on: false, so: 'That a mango is gone. It is a story, so nobody has to learn anything, and nobody gets a score.' },
] as const

/** Her first box is done and she looks up. The visitor picks what the grown-up says. */
export function FirstEvening() {
  const [at, setAt] = useState<number | null>(null)
  const said = at === null ? null : ANSWERS[at]!
  return (
    <div className="evening-play">
      <ol className="evening-boxes" aria-hidden="true">
        <li><Performer {...KINGS.angry} face={null} playing={null} /></li>
        <li className={said?.on ? 'on' : 'empty'}>{said?.on ? <Performer key={at} drawing={DRAWINGS.cat} mouth={MOUTHS.cat} face={null} playing={null} drawIn /> : 2}</li>
        <li className="empty">3</li>
      </ol>
      <p className="lead" id="you-say">She has drawn a king who lost his mango. Now she looks at you. You say:</p>
      <div className="chips" role="group" aria-labelledby="you-say">
        {ANSWERS.map((a, i) => <button key={a.say} type="button" aria-pressed={at === i} onClick={() => setAt(i)}>{a.say}</button>)}
      </div>
      <p className={`evening-so${said ? (said.on ? ' yes' : ' no') : ''}`} role="status">{said?.so ?? 'Two of these keep the story going. Two of them end it.'}</p>
    </div>
  )
}
