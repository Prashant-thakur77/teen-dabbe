import { lazy, Suspense } from 'react'
import { Game } from '../home/Game.tsx'
import { Journey } from '../home/Journey.tsx'
import { Kept } from '../home/Kept.tsx'
import { Tonight } from '../home/Tonight.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'

const SameWords = lazy(() => import('../home/SameWords.tsx').then((m) => ({ default: m.SameWords })))
/** The four labels carry their drawn words with them, so they come after the first screen. */
const FourLabels = lazy(() => import('../home/FourLabels.tsx').then((m) => ({ default: m.FourLabels })))

export function Home() {
  return (
    <div className="site">
      <Header here="/" />
      <main>
        <Game />
        <Suspense fallback={<div className="same-wait" />}><SameWords /></Suspense>
        <Journey />
        <section className="his-box" aria-labelledby="his">
          <div className="his-words">
            <h2 id="his">Then he draws the ending</h2>
            <p className="lead">Box four comes back to her in her language. Now she has to guess.</p>
          </div>
          <Suspense fallback={<div className="four-wait" />}><FourLabels /></Suspense>
        </section>
        <Tonight />
        <Kept />
      </main>
      <SiteFoot />
    </div>
  )
}
