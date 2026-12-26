import { useEffect, useRef } from 'react'
import type { Playing } from '../sound.ts'
import { shout } from './ink.ts'
import { lessMotion } from '../ui/motion.ts'

export const QUIET = shout(0, 0)

/** The ink strokes around the figure. They shoot out as far as the voice is loud. */
export function Shout({ playing }: { playing: Playing | null }) {
  const path = useRef<SVGPathElement>(null)
  useEffect(() => {
    const ink = path.current
    if (!ink || !playing || lessMotion()) return
    let id = 0
    let loud = 0
    const frame = () => {
      // Shoots out at once and sinks back slowly, as a shout does.
      loud = Math.max(playing.level(), loud * 0.86)
      ink.setAttribute('d', shout(loud, playing.seconds()))
      id = requestAnimationFrame(frame)
    }
    frame()
    return () => {
      cancelAnimationFrame(id)
      ink.setAttribute('d', QUIET)
    }
  }, [playing])
  return <svg className="shout" viewBox="-170 -170 340 340" aria-hidden="true"><path ref={path} d={QUIET} /></svg>
}
