import { STROKES } from '../../shared/drawings.ts'
import { Band } from '../home/Band.tsx'
import { FIRST_ASK, FIRST_TOLD, HERO } from '../home/words.ts'
import { Label } from '../print/Label.tsx'
import { QUIET } from '../print/Shout.tsx'
import { Header } from '../site/Header.tsx'
import { CRAYONS } from '../stage/colours.ts'

/** The first screen of the home page as plain HTML. It stands in the file itself, so a slow phone shows the king before the script is there. */
export function First() {
  const king = (
    <div className="figure">
      <svg className="shout" viewBox="-170 -170 340 340" aria-hidden="true"><path d={QUIET} /></svg>
      <svg id="first" className="under first" viewBox="0 0 1000 1000" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {STROKES.king.map((s, i) => <path key={i} stroke={CRAYONS[s.c]} strokeWidth={s.w} d={`M${s.p.join(' ')}`} />)}
      </svg>
    </div>
  )
  return (
    <div className="site">
      <Header here="/" />
      <main>
        <section>
          <Label ink="king" step="ready" figure={king} band={<Band at={0} heard={[]} />}>
            <h1>{HERO}</h1>
            <div className="panel">
              <div className="slip">
                <p className="lead told-first">{FIRST_TOLD}</p>
                <p className="lead ask-first">{FIRST_ASK}</p>
              </div>
              <div className="row">
                <span className="button big tap-too">Tap the king <span lang="hi" className="print">छुओ</span></span>
                <a className="second-way" href="/make">Make one with your child</a>
              </div>
            </div>
          </Label>
        </section>
      </main>
    </div>
  )
}
