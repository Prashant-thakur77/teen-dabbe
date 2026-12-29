import type { ReactNode } from 'react'
import { FILM } from '../../shared/repo.ts'
import { areStandins } from '../clips.ts'
import { Icon } from '../ui/icons.tsx'
import { FootMark } from './FootMark.tsx'
import { LINKS } from './links.ts'
import { Scribble } from './Scribble.tsx'

const here = typeof location === 'undefined' ? '' : location.pathname
/** The page one is on needs no way to itself. */
const Way = ({ href, children }: { href: string; children: string }) => (href === here ? null : <a href={href}>{children}</a>)
const more = LINKS.filter((l) => l.href !== '/results' && l.href !== '/try')

/** The end of every public page. The first page has an empty box and the question every story ends with. On the others somebody in the grass asks it. */
export function SiteFoot({ bare = false, short = false, asks }: { /** The page above has an empty box of its own. */ bare?: boolean; /** The box to draw in is on the first page only. */ short?: boolean; /** Who stands in the grass. */ asks?: ReactNode }) {
  return (
    <footer className={`site-foot${short ? ' inner' : ''}`}>
      {asks}
      {!bare && !short && (
        <div className="and-then">
          <div>
            <h2><span lang="hi" className="print">फिर?</span> <span lang="ta" className="print">அப்புறம்?</span> And then?</h2>
            <p className="lead">That is all a listener has to say. Draw somebody in the box, and they say it too.</p>
          </div>
          <Scribble />
        </div>
      )}
      <nav aria-label="All pages" className="foot-ways">
        {short && <div className="foot-make"><p>Three boxes and three lines. No login.</p><a className="button" href="/make">Make yours <Icon name="next" /></a></div>}
        <div>
          <h2>For you</h2>
          <Way href="/">Guess first</Way>
          <Way href="/make">Make a comic</Way>
          <Way href="/paper">Draw on paper</Way>
          {more.map((l) => <Way key={l.href} href={l.href}>{l.name}</Way>)}
        </div>
        <div>
          <h2>For judges and builders</h2>
          <Way href="/try">Three steps</Way>
          <Way href="/results">What we measured</Way>
          <Way href="/builders">For builders</Way>
        </div>
      </nav>
      <div className="foot-last">
        <FootMark />
        <p className="fine">
          The voices are made by AI, by Sarvam. Mithi and her grandfather are a made-up family. <a href={FILM}>Watch the film</a>.
          {areStandins && ' These are stand-in sounds. The real voices are not in yet.'}
        </p>
      </div>
    </footer>
  )
}
