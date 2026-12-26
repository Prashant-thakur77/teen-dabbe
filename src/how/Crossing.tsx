import { STAGES } from './trip.ts'

const [HI, TA] = [STAGES[3]!, STAGES[4]!]

/** Her strip stays on her side. A copy of it moves over the border as the page is scrolled, and right of the border its letters are Tamil. */
export const Crossing = () => (
  <div className="crossing" role="img" aria-label={`${HI.line} crosses the border and becomes ${TA.line}`}>
    <div className="side" aria-hidden="true"><span lang="hi" className="print">{HI.line}</span><span lang="hi" className="print goes">{HI.line}</span></div>
    <div className="side" aria-hidden="true"><span lang="ta" className="print goes">{TA.line}</span></div>
  </div>
)
