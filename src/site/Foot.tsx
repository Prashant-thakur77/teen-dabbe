import type { ReactNode } from 'react'
import { areStandins } from '../clips.ts'
import { Icon } from '../ui/icons.tsx'
import { FootMark } from './FootMark.tsx'
import { LINKS } from './links.ts'
import { Scribble } from './Scribble.tsx'

/** The end of every public page: an empty box, and the question every story ends with. */
export function SiteFoot({ bare = false, short = false, asks }: { /** The page above has an empty box of its own. */ bare?: boolean; /** Only the question stands here. The box to draw in is on the first page. */ short?: boolean; /** Who stands in the grass. */ asks?: ReactNode }) {
  return (
    <footer className="site-foot">
      {asks}
      {!bare && (
        <div className={`and-then${short ? ' short' : ''}`}>
          <div>
            <h2><span lang="hi" className="print">फिर?</span> <span lang="ta" className="print">அப்புறம்?</span> And then?</h2>
            {!short && <p className="lead">That is all a listener has to say. Draw somebody in the box, and they say it too.</p>}
          </div>
          {short ? <a className="button" href="/make">Make yours <Icon name="next" /></a> : <Scribble />}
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
      <div className="foot-last">
        <FootMark />
        <p className="fine">
          The voices are made by AI, by Sarvam. Mithi and her grandfather are a made-up family.
          {areStandins && ' These are stand-in sounds. The real voices are not in yet.'}
        </p>
      </div>
    </footer>
  )
}
