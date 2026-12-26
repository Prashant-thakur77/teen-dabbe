import type { CSSProperties, ReactNode } from 'react'
import { boundsOf } from '../../shared/figures.ts'
import type { Drawing, Point } from '../../shared/types.ts'
import { Performer } from '../stage/Performer.tsx'
import './postage.css'

/** The drawing paper is a thousand wide, the picture on a stamp a fifth taller than wide, and a little of it stays free. */
const PAPER = 1000
const TALL = 1.2
const ROOM = 0.86

/** Her figure fills the stamp, wherever on the paper she drew it and however small. */
function fitted({ strokes }: Drawing): CSSProperties {
  const { x, y, w, h } = boundsOf(strokes)
  const scale = Math.min(2.6, (ROOM * PAPER) / Math.max(w, 1), (ROOM * TALL * PAPER) / Math.max(h, 1))
  return { width: `${(scale * 100).toFixed(1)}%`, translate: `${(-(x + w / 2) / PAPER * 100).toFixed(1)}% ${(-(y + h / 2) / PAPER * 100).toFixed(1)}%` }
}

type Props = {
  drawing: Drawing
  mouth?: Point | undefined
  /** All of a drawing, and not a head and shoulders. */
  whole?: boolean
  first?: boolean
  /** A new value stamps it again. */
  mark?: number
  children?: ReactNode
}

/** A postage stamp with one of her figures on it. What stands in the round mark is up to the page. */
export function Postage({ drawing, mouth, whole = false, first = false, mark = 0, children }: Props) {
  const figure = <Performer drawing={drawing} mouth={mouth} face={null} playing={null} />
  return (
    <div className="postage" aria-hidden="true">
      <div className="postage-paper"><div className="postage-sun">{whole ? <div className="postage-fit" style={fitted(drawing)}>{figure}</div> : figure}</div></div>
      <svg key={mark} viewBox="0 0 300 160" className={`postmark${first ? ' first' : ''}`}>
        <circle cx="80" cy="80" r="72" /><circle cx="80" cy="80" r="56" />
        <path d="M150 48q18-14 36 0t36 0 36 0 36 0M154 80q18-14 36 0t36 0 36 0 36 0M150 112q18-14 36 0t36 0 36 0 36 0" />
        {children}
      </svg>
    </div>
  )
}
