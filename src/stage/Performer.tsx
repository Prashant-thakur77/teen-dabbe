import { useEffect, useMemo, useRef, useState } from 'react'
import { figureAt } from '../../shared/figures.ts'
import { pose, standing } from '../../shared/motion.ts'
import type { Drawing, Face, Point } from '../../shared/types.ts'
import type { Playing } from '../sound.ts'
import { growing, MARGIN, paint, paperGrows, prepare, type Scene } from './crayon.ts'
import { lessMotion } from '../ui/motion.ts'
import { inTurn } from './inTurn.ts'

type Props = {
  drawing: Drawing
  mouth?: Point | undefined
  /** How many of the last strokes are the face it makes. They are drawn on when the feeling comes out. */
  marks?: number
  /** Null while the face is still a secret. */
  face: Face | null
  playing: Playing | null
  /** The figure clears its throat while the voice gets ready. */
  waiting?: boolean
  /** A thumbnail: thicker crayon, so it can still be seen. */
  tiny?: boolean
  /** The strokes appear one after another. */
  drawIn?: boolean
  /** It stands on printed ink and not on paper, so it brings its own paper along. */
  printed?: boolean
  /** Painted even when it is far below the screen, because the page may be printed. */
  atOnce?: boolean
}

/** As many dots as the screen can show in the room the drawing has, and no more. */
function dotsFor(canvas: HTMLCanvasElement): number {
  const paper = (canvas.clientWidth / (1 + 2 * MARGIN)) * Math.min(2, devicePixelRatio || 1)
  return Math.min(1100, Math.max(160, Math.ceil(paper / 80) * 80))
}

/** A drawing whose figure moves with the voice. It is painted when it is nearly in sight, unless it has to be there at once. */
export function Performer({ drawing: whole, mouth, marks = 0, face, playing, waiting = false, tiny = false, drawIn = false, printed = false, atOnce = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState(0)
  const [done, setDone] = useState<{ scene: Scene; size: number } | null>(null)
  const drawnOnce = useRef(false)
  /** The sheets on show, for the marks that are drawn on top of them. */
  const shown = useRef<Scene | null>(null)
  const drawing = useMemo(() => (tiny ? { ...whole, strokes: whole.strokes.map((s) => ({ ...s, w: s.w * 1.5 + 14 })) } : whole), [whole, tiny])
  const members = useMemo(
    () => {
      const hers = drawing.strokes.length - marks
      const all = drawing.strokes.map((_, i) => i)
      return mouth && hers ? [...figureAt(drawing.strokes.slice(0, hers), mouth, 1500), ...all.slice(hers)] : all
    },
    [drawing, mouth, marks],
  )

  useEffect(() => {
    const el = canvas.current!
    let near = atOnce
    // A drawing that gets a little bigger stays as it is. One that gets much bigger is painted again.
    const measure = () => {
      if (near && el.clientWidth) setSize((now) => { const best = tiny ? 160 : dotsFor(el); return best > now * 1.25 ? best : now })
    }
    const room = new ResizeObserver(measure)
    const sight = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return
      near = true
      sight.disconnect()
      measure()
    }, { rootMargin: '70% 50%' })
    measure()
    room.observe(el)
    sight.observe(el)
    return () => {
      room.disconnect()
      sight.disconnect()
    }
  }, [tiny, atOnce])

  useEffect(() => {
    if (!size) return
    let gone = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const all = async () => {
      const scene = await prepare(drawing, members, mouth, size, printed, face === 'sad')
      if (gone) return
      drawnOnce.current = true
      shown.current = scene
      setDone({ scene, size })
    }
    // Only on first sight. Fresh data for the same box must not draw it all over again.
    if (drawIn && !drawnOnce.current && !lessMotion() && !drawing.image && drawing.strokes.length > 1) {
      const { whole, add } = growing(drawing.strokes, size, size, size / 1000)
      // The paper comes in behind a line only when that line has closed something in.
      const paper = printed ? paperGrows(whole, size) : null
      const scene: Scene = { ...(paper ? { body: paper.body } : {}), figure: [whole], rest: [], foot: { x: 500, y: 980 }, mouth: { x: 500, y: 500 } }
      const next = (i: number) => {
        if (gone) return
        if (i === drawing.strokes.length) return void all()
        add(i)
        paper?.more()
        setDone({ scene: { ...scene }, size })
        timer = setTimeout(() => inTurn(() => next(i + 1)), 900 / drawing.strokes.length)
      }
      inTurn(() => next(0))
    } else if (marks && shown.current && !lessMotion() && !drawing.image) {
      const figure = members.map((i) => drawing.strokes[i]!)
      const { whole, add } = growing(figure, size, size, size / 1000)
      const scene: Scene = { ...shown.current, figure: [whole] }
      const hers = figure.length - marks
      for (let i = 0; i < hers; i++) add(i)
      const next = (i: number) => {
        if (i === figure.length) return void all()
        add(i)
        setDone({ scene: { ...scene }, size })
        timer = setTimeout(() => next(i + 1), 240 / marks)
      }
      next(hers)
    } else void all()
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [drawing, members, mouth, marks, size, drawIn, printed, face === 'sad'])

  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g || !done) return
    const calm = lessMotion()
    const began = performance.now()
    let id = 0
    const frame = () => {
      const t = (performance.now() - began) / 1000
      const cough = waiting ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.9) > 0.2 ? 0.5 : 0) : 0
      const level = playing ? playing.level() : cough
      const moves = pose(waiting ? null : playing ? face : null, level, t, calm)
      paint(g, done.scene, marks && face && !waiting ? standing(moves, face, !!playing) : moves, done.size, playing || waiting ? t : 0, playing ? level : 0, face, calm)
      if (playing || waiting) id = requestAnimationFrame(frame)
    }
    frame()
    return () => cancelAnimationFrame(id)
  }, [done, playing, waiting, face, marks])

  const full = done ? done.size + 2 * Math.round(done.size * MARGIN) : 1
  return <canvas ref={canvas} width={full} height={full} className="performer" aria-hidden="true" />
}
