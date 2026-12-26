import { useEffect, useMemo, useState } from 'react'
import { DRAWINGS, type Figure } from '../../shared/drawings.ts'
import type { Posed } from '../../shared/poses.ts'
import type { Drawing, Face, Point } from '../../shared/types.ts'

type Bodies = Record<Figure, Record<Face, Posed>>

/** Which ready drawing this is, line for line. One more stroke of hers, and it is hers. */
export function readyFigure({ strokes, image }: Drawing): Figure | null {
  if (image) return null
  const same = (f: Figure) => {
    const own = DRAWINGS[f].strokes
    return own === strokes || (own.length === strokes.length && own.every((s, i) => s.c === strokes[i]!.c && s.p.length === strokes[i]!.p.length && s.p.every((n, k) => Math.abs(n - strokes[i]!.p[k]!) < 1)))
  }
  return (Object.keys(DRAWINGS) as Figure[]).find(same) ?? null
}

/** A ready drawing acts in the body of its feeling, once that may be shown. What a child has drawn is never redrawn. */
export function useBody(drawing: Drawing, mouth: Point | undefined, face: Face | null): { drawing: Drawing; mouth?: Point } {
  const figure = useMemo(() => readyFigure(drawing), [drawing])
  const [bodies, setBodies] = useState<Bodies | null>(null)
  useEffect(() => {
    let gone = false
    // Fetched for every ready drawing alike, so asking for it says nothing about the face.
    if (figure) import('../../shared/bodies.ts').then((m) => !gone && setBodies(m.BODIES), () => {})
    return () => { gone = true }
  }, [figure])
  return (figure && face && bodies?.[figure][face]) || { drawing, ...(mouth ? { mouth } : {}) }
}
