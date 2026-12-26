import { useRef, useState, type ReactNode } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { MITHI, MITHI_MOUTH } from '../../shared/mithi.ts'
import { KINGS } from '../../shared/poses.ts'
import { moveTo } from '../site/moveTo.ts'
import { Felt } from '../stage/Felt.tsx'
import { Performer } from '../stage/Performer.tsx'

const ANSWERS = [
  { say: 'And then?', on: true, so: 'She picks up a crayon. The page has the same habit: when she is stuck, it asks one question about her own story, and tells none of it.' },
  { say: 'His mango is gone!', on: true, so: 'You said it back to her. Now she knows somebody listened, and there is room for what comes next.' },
  { say: 'That is not how a king looks.', on: false, so: 'Now she is drawing for you, not for the king. The page never corrects a picture. It never corrects a word either.' },
  { say: 'What do we learn from this?', on: false, so: 'That a mango is gone. It is a story, so nobody has to learn anything, and nobody gets a score.' },
] as const

/** Her first box is done and she looks up. The visitor picks what the grown-up says, and sees it in her face. */
export function FirstEvening({ children }: { children: ReactNode }) {
  const [at, setAt] = useState<number | null>(null)
  const boxes = useRef<HTMLOListElement>(null)
  const say = (i: number) => {
    setAt(i)
    // On a phone her face stands over the page, so the boxes come up to just under it.
    if (matchMedia('(max-width: 1000px)').matches) moveTo(boxes.current)
  }
  const said = at === null ? null : ANSWERS[at]!
  return (
    <section className="evening" aria-labelledby="evening">
      <div className={`evening-her${said ? (said.on ? ' glad' : ' hurt') : ''}`} aria-hidden="true">
        <div><Felt printed drawing={MITHI} mouth={MITHI_MOUTH} face={said ? (said.on ? 'laugh' : 'sad') : null} playing={null} /></div>
      </div>
      <div className="evening-play">
        <div className="evening-words">
          <h2 id="evening">The first evening</h2>
          <p className="lead">You need a phone, a finger and one question.</p>
        </div>
        <ol ref={boxes} className="evening-boxes" aria-hidden="true">
          <li><Performer {...KINGS.angry} face={null} playing={null} /></li>
          <li className={said?.on ? 'on' : said ? 'empty lost' : 'empty'}>{said?.on ? <Performer key={at} drawing={DRAWINGS.cat} mouth={MOUTHS.cat} face={null} playing={null} drawIn /> : 2}</li>
          <li className={said && !said.on ? 'empty lost' : 'empty'}>3</li>
        </ol>
        <div className="evening-talk">
          <p className="lead" id="you-say">She has drawn a king who lost his mango. Now she looks at you. You say:</p>
          <div className="replies" role="group" aria-labelledby="you-say">
            {ANSWERS.map((a, i) => <button key={a.say} type="button" aria-pressed={at === i} data-ends={a.on ? undefined : ''} onClick={() => say(i)}>{a.say}</button>)}
          </div>
          <p className="evening-so" role="status">{said?.so ?? 'Two of these keep the story going. Two of them end it.'}</p>
        </div>
        {children}
      </div>
    </section>
  )
}
