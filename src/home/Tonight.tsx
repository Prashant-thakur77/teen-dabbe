import { STROKES } from '../../shared/drawings.ts'
import { FACES } from '../../shared/types.ts'
import { CRAYONS } from '../stage/colours.ts'
import { FaceIcon } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'

/** The cat, stroke after stroke, as far as the page has been scrolled. */
const Drawn = () => (
  <svg className="drawn" viewBox="150 90 760 890" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {STROKES.cat.map((s, i) => <path key={i} pathLength={1} style={{ '--n': i / STROKES.cat.length } as React.CSSProperties} stroke={CRAYONS[s.c]} strokeWidth={s.w * 1.25} d={`M${s.p.join(' ')}`} />)}
  </svg>
)

/** What a family does, in the order they do it. */
export function Tonight() {
  return (
    <section className="tonight" aria-labelledby="tonight">
      <h2 id="tonight">Tonight, instead of one more video</h2>
      <ol>
        <li className="t-draw"><Drawn /><h3>She draws a box.</h3><p>With a finger, or on paper. Then she touches who is talking.</p></li>
        <li className="t-say"><div className="t-mic" aria-hidden="true"><Icon name="mic" /></div><h3>She says what happens.</h3><p>One line, in her language. If she stops, the page asks one question about her story. It never tells it for her.</p></li>
        <li className="t-face"><div className="t-faces" aria-hidden="true">{FACES.map((f) => <FaceIcon key={f} face={f} />)}</div><h3>She picks a face.</h3><p>The figure says her line that way. Not like that? She asks for another go.</p></li>
        <li className="t-send"><div className="t-letter" aria-hidden="true"><b>4</b></div><h3>You send one link.</h3><p>He opens it in his language, guesses her three faces and draws box four.</p></li>
      </ol>
      <div className="row">
        <a className="button big" href="/make">Draw box one <Icon name="next" /></a>
        <a className="second-way" href="/paper">No phone for her? Use paper</a>
      </div>
    </section>
  )
}
