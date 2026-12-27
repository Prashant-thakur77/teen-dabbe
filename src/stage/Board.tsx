import { useEffect, useRef } from 'react'
import { LIMITS, type Stroke } from '../../shared/types.ts'
import { drawStroke } from './crayon.ts'

type Props = {
  strokes: Stroke[]
  /** The photographed drawing she goes on drawing over. */
  image?: string | undefined
  colour: number
  width: number
  onStroke(s: Stroke): void
  label: string
  /** A box in the middle of a page. Until it is tapped, a finger on it only scrolls past. A mouse or a pen draws at once. */
  asleep?: boolean
  onWake?(): void
}

const steady = () => 0.5

/** The paper she draws on. One finger draws; the palm and other fingers do nothing. */
export function Board({ strokes, image, colour, width, onStroke, label, asleep = false, onWake }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const now = useRef<{ id: number; stroke: Stroke } | null>(null)
  const size = 1000

  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    g.clearRect(0, 0, size, size)
    for (const s of strokes) drawStroke(g, s, steady, 0)
  }, [strokes])

  const at = (e: { clientX: number; clientY: number }) => {
    const box = canvas.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * size, ((e.clientY - box.top) / box.height) * size] as const
  }
  const redraw = () => {
    const g = canvas.current!.getContext('2d')!
    g.clearRect(0, 0, size, size)
    for (const s of strokes) drawStroke(g, s, steady, 0)
    if (now.current) drawStroke(g, now.current.stroke, steady, 0)
  }

  return (
    <>
      {image && <img className="under" src={image} alt="" />}
      <canvas
        ref={canvas}
        width={size}
        height={size}
        className={`paper-canvas board${asleep ? ' asleep' : ''}`}
        role="img"
        aria-label={label}
        onPointerDown={(e) => {
          if (asleep && e.pointerType === 'touch') return
          if (now.current || strokes.length >= LIMITS.strokes) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const [x, y] = at(e)
          now.current = { id: e.pointerId, stroke: { c: colour, w: width, p: [Math.round(x), Math.round(y)] } }
          redraw()
        }}
        onPointerMove={(e) => {
          const n = now.current
          if (!n || n.id !== e.pointerId) return
          const steps = e.nativeEvent.getCoalescedEvents?.() ?? []
          for (const step of steps.length ? steps : [e]) {
            const [x, y] = at(step)
            const p = n.stroke.p
            if (Math.hypot(x - p.at(-2)!, y - p.at(-1)!) >= 6) p.push(Math.round(Math.max(0, Math.min(size, x))), Math.round(Math.max(0, Math.min(size, y))))
          }
          redraw()
        }}
        onPointerUp={(e) => {
          // A scroll ends in pointercancel, so a finger that lifts here has tapped.
          if (asleep && e.pointerType === 'touch') return onWake?.()
          const n = now.current
          if (!n || n.id !== e.pointerId) return
          now.current = null
          onStroke(n.stroke)
        }}
        onPointerCancel={() => {
          now.current = null
          redraw()
        }}
      />
    </>
  )
}
