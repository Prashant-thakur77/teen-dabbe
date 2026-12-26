import { STAGES } from './trip.ts'

const [HI, TA] = [STAGES[3]!, STAGES[4]!]

/** One strip of paper moves over the border as the page is scrolled. Left of it the letters are Hindi, right of it they are Tamil. */
export const Crossing = () => (
  <div className="crossing" role="img" aria-label={`${HI.line} crosses the border and becomes ${TA.line}`}>
    <div className="side" aria-hidden="true"><span lang="hi" className="print">{HI.line}</span></div>
    <div className="side" aria-hidden="true"><span lang="ta" className="print">{TA.line}</span></div>
  </div>
)
