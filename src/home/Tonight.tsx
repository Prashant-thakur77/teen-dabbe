import { lazy, Suspense, useEffect, useState } from 'react'
import { Crayon, type Picture } from '../stage/Crayon.tsx'
import { Icon } from '../ui/icons.tsx'
import { whenCalm } from './calm.ts'

/** The third box can be played with. It comes when the page has nothing better to do, like the pictures. */
const Picks = lazy(() => import('./Picks.tsx'))

type Scene = 'draws' | 'says' | 'picks' | 'hears'

/** Width, height and ground of each picture, so its box stands before the drawing has come. */
const EMPTY: Record<Scene, [w: number, h: number, ground: string]> = {
  draws: [1300, 860, '#8fd9cd'], says: [1000, 860, '#fbd3dc'], picks: [1000, 860, '#f7dc1b'], hears: [1000, 860, '#f58a07'],
}

const STEPS: [Scene, string, string][] = [
  ['draws', 'She draws a box.', 'With a finger, or on paper. Then she touches who is talking.'],
  ['says', 'She says what happens.', 'One line, in her language. If she stops, the page asks one question about her story. It never tells it for her.'],
  ['picks', 'She picks a face.', 'The drawing says her line that way. Tap one. Not like that? She asks for another go.'],
  ['hears', 'You send one link.', 'He opens it in his language, guesses her three faces and draws box four.'],
]

/** What a family does, in the order they do it, on a comic page whose last box is still empty. */
export function Tonight() {
  const [pictures, setPictures] = useState<Record<Scene, Picture>>()
  useEffect(() => whenCalm(() => void import('./evening.ts').then((m) => setPictures(m.EVENING)).catch(() => {})), [])
  return (
    <section className="tonight" aria-labelledby="tonight">
      <h2 id="tonight">Tonight, instead of one more video</h2>
      <ol>
        {STEPS.map(([scene, what, how], i) => {
          const [w, h, ground] = EMPTY[scene]
          return (
            <li key={scene}>
              <div className="t-box" style={{ aspectRatio: `${w} / ${h}`, background: ground }}>{pictures && (scene === 'picks' ? <Suspense><Picks /></Suspense> : <Crayon picture={pictures[scene]} wait={(i % 2) * 700} />)}</div>
              <h3>{what}</h3>
              <p>{how}</p>
            </li>
          )
        })}
        <li>
          <a className="t-yours" href="/make"><b aria-hidden="true">1</b>Draw box one <Icon name="next" /></a>
          <p><a href="/paper">No phone for her? Use paper</a></p>
        </li>
      </ol>
    </section>
  )
}
