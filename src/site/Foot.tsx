import { areStandins } from '../clips.ts'
import { Mark } from '../ui/Brand.tsx'
import { LINKS } from './links.ts'
import { Scribble } from './Scribble.tsx'

/** The end of every public page: an empty box, and the question every story ends with. */
export function SiteFoot({ bare = false }: { /** The page above has an empty box of its own. */ bare?: boolean }) {
  return (
    <footer className="site-foot">
      {!bare && (
        <div className="and-then">
          <div>
            <h2><span lang="hi" className="print">फिर?</span> <span lang="ta" className="print">அப்புறம்?</span> And then?</h2>
            <p className="lead">That is all a listener has to say. Here is an empty box.</p>
          </div>
          <Scribble />
        </div>
      )}
      <nav aria-label="All pages">
        <a href="/">Guess first</a>
        {LINKS.map((l) => <a key={l.href} href={l.href}>{l.name}</a>)}
        <a href="/make">Make a comic</a>
        <a href="/paper">Draw on paper</a>
        <a href="/try">Three steps for judges</a>
        <a href="/builders">For builders</a>
      </nav>
      <p className="fine">
        The voices are made by AI, by Sarvam. Mithi and her grandfather are a made-up family.
        {areStandins && ' These are stand-in sounds. The real voices are not in yet.'}
      </p>
      <a href="/" className="foot-mark" aria-label="Teen Dabbe, back to the first page"><Mark /></a>
    </footer>
  )
}
