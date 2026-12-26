import { useLayoutEffect, useRef, useState } from 'react'
import { down, type Piece } from './thread.ts'

/** Where on the screen the end of the line is while the page is scrolled: this far from the top. */
const PEN = 0.62
/** From the middle of the line to the edge of the screen. */
const GAP = 10
/** How much of a screen is scrolled while the line goes round in one box. */
const LOOP = 0.16

/** The line on a phone. It is measured on the page, because the words between the boxes are longer on one phone than on another. */
export function Road() {
  const svg = useRef<SVGSVGElement>(null)
  const [road, setRoad] = useState<{ pieces: Piece[]; tall: number } | null>(null)

  useLayoutEffect(() => {
    const sheet = svg.current!.parentElement!
    const measure = () => {
      if (!svg.current || getComputedStyle(svg.current).display === 'none') return
      const { left, top, height } = sheet.getBoundingClientRect()
      const rooms = [...sheet.querySelectorAll('.open-box')].map((b) => { const r = b.getBoundingClientRect(); return { x: r.left - left, y: r.top - top, w: r.width } })
      setRoad({ pieces: down(rooms, GAP - left, document.documentElement.clientWidth - left - GAP), tall: height })
    }
    const room = new ResizeObserver(measure)
    room.observe(sheet)
    return () => room.disconnect()
  }, [])

  /** Each piece is drawn after the one before it. In a box it goes round and round, and that takes a while; in a margin it keeps up with the page. */
  const when = ({ pieces, tall }: { pieces: Piece[]; tall: number }): string[] => {
    const loop = LOOP * innerHeight
    const at = (y: number) => `cover ${((100 * (y + (1 - PEN) * innerHeight)) / (tall + innerHeight)).toFixed(2)}%`
    let now = pieces[0]!.from - loop
    return pieces.map((p, i) => {
      const from = now
      now = i % 2 ? Math.max(now, p.to) : now + loop
      return `${at(from)} ${at(now)}`
    })
  }
  const parts = road && when(road)

  return (
    <svg ref={svg} className="thread road" aria-hidden="true">
      {road && ['edge', ''].map((kind) => road.pieces.map((p, i) => <path key={kind + i} className={kind || undefined} pathLength="1" d={p.d} style={{ animationRange: parts![i] }} />))}
    </svg>
  )
}
