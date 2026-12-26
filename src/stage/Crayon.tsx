import { useEffect, useRef, useState } from 'react'
import { boundsOf } from '../../shared/figures.ts'
import type { Stroke } from '../../shared/types.ts'
import { lessMotion } from '../ui/motion.ts'
import { useSeen } from '../ui/useSeen.ts'
import { CRAYONS } from './colours.ts'
import { growing } from './crayon.ts'

/** A picture in crayon on a printed ground. Colour 6 is a sheet of paper, colour 7 is the ground again, in front of what lies behind. */
export type Picture = { w: number; h: number; ground: string; floor: [colour: string, from: number]; strokes: Stroke[] }

const TURNS = 3
const PAPER = '#fffdf6'

/** Where the edge of the shape at `i` is drawn: the next line that covers the same ground. A shape is never on show without it. */
function edgeOf(strokes: Stroke[], i: number): number {
  const a = boundsOf([strokes[i]!])
  const off = strokes.slice(i + 1, i + 9).map((s) => {
    const b = boundsOf([s])
    return s.c < CRAYONS.length ? Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.x + a.w - b.x - b.w), Math.abs(a.y + a.h - b.y - b.h)) : Infinity
  })
  return i + 1 + off.indexOf(Math.min(...off))
}

/** Draws itself, line by line, once enough of it is in sight. Its lines shiver when a pointer comes near. */
export function Crayon({ picture, wait = 0, share = 0.4 }: { picture: Picture; wait?: number; share?: number }) {
  const [ref, seen] = useSeen<HTMLCanvasElement>(share)
  const [width, setWidth] = useState(0)
  const done = useRef(false)
  const shiver = useRef<() => void>(undefined)

  useEffect(() => {
    const el = ref.current!
    const room = new ResizeObserver(() => setWidth(Math.round(el.clientWidth * Math.min(devicePixelRatio, 1.75))))
    room.observe(el)
    return () => room.disconnect()
  }, [ref])

  useEffect(() => {
    const el = ref.current
    if (!el || !seen || !width) return
    const height = Math.round((width * picture.h) / picture.w)
    el.width = width
    el.height = height
    const g = el.getContext('2d')!
    const sheet = (turn: number) => growing(picture.strokes, width, height, width / picture.w, turn, [PAPER, picture.ground === 'transparent' ? PAPER : picture.ground])
    const show = (from: HTMLCanvasElement) => { g.clearRect(0, 0, width, height); g.drawImage(from, 0, 0) }
    const first = sheet(0)
    let timer: ReturnType<typeof setTimeout> | undefined
    let id = 0
    let turns: HTMLCanvasElement[] | undefined
    const finish = () => {
      done.current = true
      shiver.current = () => {
        clearTimeout(timer)
        turns ??= [first.whole, ...Array.from({ length: TURNS - 1 }, (_, i) => { const s = sheet(i + 1); picture.strokes.forEach((_, n) => s.add(n)); return s.whole })]
        const next = (n: number) => { show(turns![n % TURNS]!); if (n < 9) timer = setTimeout(() => next(n + 1), 110) }
        next(1)
      }
    }
    if (done.current || lessMotion()) {
      picture.strokes.forEach((_, i) => first.add(i))
      show(first.whole)
      finish()
    } else {
      let i = 0
      const began = performance.now() + wait
      const step = (now: number) => {
        const upTo = Math.min(1, Math.max(0, (now - began) / 1100)) * picture.strokes.length
        while (i < upTo) {
          const last = picture.strokes[i]!.c < CRAYONS.length ? i : edgeOf(picture.strokes, i)
          while (i <= last && i < picture.strokes.length) first.add(i++)
        }
        show(first.whole)
        if (i < picture.strokes.length) id = requestAnimationFrame(step)
        else finish()
      }
      id = requestAnimationFrame(step)
    }
    return () => { clearTimeout(timer); cancelAnimationFrame(id) }
  }, [picture, seen, wait, width, ref])

  const [colour, from] = picture.floor
  const at = `${(from / picture.h) * 100}%`
  return (
    <canvas
      ref={ref} className="crayon-picture" aria-hidden="true" onPointerEnter={() => !lessMotion() && shiver.current?.()}
      style={{ aspectRatio: `${picture.w} / ${picture.h}`, background: `linear-gradient(${picture.ground} ${at}, ${colour} ${at})` }}
    />
  )
}
