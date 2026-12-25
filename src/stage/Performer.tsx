import { useEffect, useMemo, useRef, useState } from 'react'
import { figureAt } from '../../shared/figures.ts'
import { pose } from '../../shared/motion.ts'
import type { Drawing, Face, Point } from '../../shared/types.ts'
import type { Playing } from '../sound.ts'
import { MARGIN, paint, prepare, type Scene } from './crayon.ts'

const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Props = {
  drawing: Drawing
  mouth?: Point
  /** Null while the face is still a secret. */
  face: Face | null
  playing: Playing | null
  /** The figure clears its throat while the voice gets ready. */
  waiting?: boolean
  /** A thumbnail: thicker crayon, so it can still be seen. */
  tiny?: boolean
  /** The strokes appear one after another. */
  drawIn?: boolean
}

/** A drawing whose figure moves with the voice. */
export function Performer({ drawing: whole, mouth, face, playing, waiting = false, tiny = false, drawIn = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [scene, setScene] = useState<Scene | null>(null)
  const drawnOnce = useRef(false)
  const size = useMemo(() => tiny ? 160 : Math.min(1100, Math.round(560 * Math.min(2, devicePixelRatio || 1))), [tiny])
  const drawing = useMemo(() => (tiny ? { ...whole, strokes: whole.strokes.map((s) => ({ ...s, w: s.w * 1.5 + 14 })) } : whole), [whole, tiny])
  const members = useMemo(
    () => (mouth && drawing.strokes.length ? figureAt(drawing.strokes, mouth, 1500) : drawing.strokes.map((_, i) => i)),
    [drawing, mouth],
  )

  useEffect(() => {
    let gone = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const show = async (count: number) => {
      const part = { ...drawing, strokes: drawing.strokes.slice(0, count) }
      const next = await prepare(part, members.filter((i) => i < count), mouth, size)
      if (gone) return
      setScene(next)
      if (count < drawing.strokes.length) timer = setTimeout(() => void show(count + 1), 900 / drawing.strokes.length)
      else drawnOnce.current = true
    }
    // Only on first sight. Fresh data for the same box must not draw it all over again.
    void show(drawIn && !drawnOnce.current && !lessMotion() ? 1 : drawing.strokes.length)
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [drawing, members, mouth, size, drawIn])

  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g || !scene) return
    const calm = lessMotion()
    const began = performance.now()
    let id = 0
    const frame = () => {
      const t = (performance.now() - began) / 1000
      const cough = waiting ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.9) > 0.2 ? 0.5 : 0) : 0
      const level = playing ? playing.level() : cough
      paint(g, scene, pose(waiting ? null : playing ? face : null, level, t, calm), size, playing || waiting ? t : 0, playing ? level : 0, face, calm)
      if (playing || waiting) id = requestAnimationFrame(frame)
    }
    frame()
    return () => cancelAnimationFrame(id)
  }, [scene, playing, waiting, face, size])

  const full = size + 2 * Math.round(size * MARGIN)
  return <canvas ref={canvas} width={full} height={full} className="performer" aria-hidden="true" />
}
