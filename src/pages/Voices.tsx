import { ELEVEN, readEleven } from '../../shared/evidence.ts'
import { STANDS } from '../../shared/voices.ts'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Header } from '../site/Header.tsx'
import { Dial } from '../voices/Dial.tsx'
import { NoCopies } from '../voices/NoCopies.tsx'
import { Rulers } from '../voices/Rulers.tsx'
import { Roads } from '../voices/Roads.tsx'
import { Stage } from '../voices/Stage.tsx'
import '../voices/voices.css'

const ALL = readEleven()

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
          <div className="nobody-text">
            <h2 id="nobody">None of them is a copy of somebody</h2>
            <p className="lead">All four are ready-made voices by Sarvam. The king does not sound like her father, and nobody can make her father say something he did not say.</p>
            <p>If a family wants a real voice in a box, the box plays that recording as it is.</p>
          </div>
          <NoCopies />
          <p className="kept-line">{ELEVEN.ran && ALL
            ? <>Do they keep her words? In eleven languages, {ALL.latest.right} of {ALL.latest.total} clips had every word at the first try. <a href="/results">See what was measured</a></>
            : <a href="/results">Can you tell a performed line from a plain one?</a>}</p>
        </section>
      </main>
      <SiteFoot short asks={<Asks who="nani" name="Nani" ground="var(--teal)">{(p) => <Performer printed drawing={STANDS.daadi.drawing} mouth={STANDS.daadi.mouth} face={null} playing={p} />}</Asks>} />
    </div>
  )
}
