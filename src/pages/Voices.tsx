import { ELEVEN, readControls, readEleven, WORDS } from '../../shared/evidence.ts'
import { STANDS } from '../../shared/voices.ts'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Header } from '../site/Header.tsx'
import { Dial } from '../voices/Dial.tsx'
import { Rulers } from '../voices/Rulers.tsx'
import { Roads } from '../voices/Roads.tsx'
import { Stage } from '../voices/Stage.tsx'
import '../voices/voices.css'

const CONTROLS = readControls()
const ALL = readEleven()
const MEASURED = WORDS.ran || ELEVEN.ran

export function Voices() {
  return (
    <div className="site">
      <Header here="/voices" />
      <main>
        <Stage />
        <Roads />
        <Dial />
        <Rulers />
        <section className="nobody" aria-labelledby="nobody">
          <h2 id="nobody">None of them is a copy of somebody</h2>
          <div className="nobody-text">
            <p className="lead">All four are ready-made voices by Sarvam. A recording of your child, of you or of a grandparent is never given to a model that makes speech.</p>
            <p>So the king does not sound like her father, and nobody can make her father say something he did not say. If a family wants a real voice in a box, the box plays that recording as it is.</p>
            {!MEASURED && <p><a href="/results">Can you tell a performed line from a plain one?</a></p>}
          </div>
        </section>
        {/* Not before there is a count: a heading over "not measured yet" helps nobody. */}
        {MEASURED && <section className="kept-words" aria-labelledby="kept-words">
          <h2 id="kept-words">Do they keep her words?</h2>
          <dl>
            <div>
              <dt>After a second try</dt>
              <dd>{WORDS.ran && CONTROLS.words
                ? <><b>{CONTROLS.words.clips - CONTROLS.words.kept} of {CONTROLS.words.clips}</b> sample clips had every word. At the first try it was {CONTROLS.words.clips - CONTROLS.words.firstTake}.</>
                : 'Not measured yet. Every clip is listened to and counted, and the count will stand here.'}</dd>
            </div>
            <div>
              <dt>In all eleven languages</dt>
              <dd>{ELEVEN.ran && ALL
                ? <><b>{ALL.latest.right} of {ALL.latest.total}</b> performed clips kept every word at the first try. Read with no feeling, it was {ALL.flat.right} of {ALL.flat.total}.</>
                : 'Not measured yet. Three short lines, four feelings, no second try.'}</dd>
            </div>
            <div>
              <dt>And can people hear the feeling?</dt>
              <dd>That is the harder question. <a href="/results">See what people heard</a>, or <a href="/results#ears">let your own ears try six lines</a>.</dd>
            </div>
          </dl>
        </section>}
      </main>
      <SiteFoot short asks={<Asks who="nani" name="Nani">{(p) => <Performer printed drawing={STANDS.daadi.drawing} mouth={STANDS.daadi.mouth} face={null} playing={p} />}</Asks>} />
    </div>
  )
}
