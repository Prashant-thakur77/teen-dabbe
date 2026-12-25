import { useState } from 'react'
import { nextThree, THREES, threeClip, type Three } from '../../shared/threes.ts'
import { clip } from '../clips.ts'
import { FIRST_THREE, MarkBox, Name } from '../ui/Brand.tsx'
import { usePlayer } from '../usePlayer.ts'

/** The name at the end of a page, as wide as the page. A tap on a box says three in one more language. */
export function FootMark() {
  const [shown, setShown] = useState(FIRST_THREE)
  /** The box tapped last, and what it showed before. */
  const [last, setLast] = useState<{ box: number; was: Three } | null>(null)
  const { play } = usePlayer()
  const told = last && THREES.find((t) => t.id === shown[last.box])!
  const roll = (i: number) => {
    const now = nextThree(shown, i)
    setShown(shown.map((t, n) => (n === i ? now : t)))
    setLast({ box: i, was: shown[i]! })
    play(clip(threeClip(now))).catch(() => {})
  }
  return (
    <div className="foot-end">
      <p className="foot-say" role="status">
        {told ? <><b>{told.sounds}.</b> Three in {told.name}.</> : <><b>Teen</b> is three in Hindi, <b>dabbe</b> are boxes. Tap one.</>}
      </p>
      <div className="foot-mark">
        {shown.map((three, i) => (
          <button key={i} type="button" aria-label={`Three in ${THREES.find((t) => t.id === three)!.name}. Tap for another language`} onClick={() => roll(i)}>
            <svg className="mark" viewBox={`${3 + i * 126} 0 126 132`} aria-hidden="true"><MarkBox i={i} three={three} below={last?.box === i ? last.was : undefined} /></svg>
          </button>
        ))}
        <a href="/" aria-label="Teen Dabbe, back to the first page"><svg className="mark" viewBox="381 0 315 132" aria-hidden="true"><Name /></svg></a>
      </div>
    </div>
  )
}
