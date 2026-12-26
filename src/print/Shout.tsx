import { useEffect, useRef } from 'react'
import type { Playing } from '../sound.ts'
import { shout } from './ink.ts'
import { lessMotion } from '../ui/motion.ts'

export const QUIET = shout(0, 0)

/** How long the ink takes to come back to rest, in milliseconds. */
const REST = 200

/** The ink around the figure. It gets as heavy as the voice is loud, and is quiet again soon after. */
export function Shout({ playing }: { playing: Playing | null }) {
  const path = useRef<SVGPathElement>(null)
  const loud = useRef(0)
  useEffect(() => {
    const ink = path.current
    if (!ink || lessMotion() || (!playing && !loud.current)) return
    let id = 0
    const [from, since] = [loud.current, performance.now()]
    const frame = () => {
      const past = performance.now() - since
      // Swells at once and sinks back slowly, as a shout does.
      loud.current = playing ? Math.max(playing.level(), loud.current * 0.86) : Math.max(0, from * (1 - past / REST))
      ink.setAttribute('d', loud.current ? shout(loud.current, playing ? playing.seconds() : past / 1000) : QUIET)
      if (playing || loud.current) id = requestAnimationFrame(frame)
    }
    frame()
    return () => cancelAnimationFrame(id)
  }, [playing])
  return <svg className="shout" viewBox="-170 -170 340 340" aria-hidden="true"><path ref={path} d={QUIET} /></svg>
}
