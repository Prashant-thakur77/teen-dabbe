import { useEffect, useMemo, useState } from 'react'
import { act, type Acting } from '../../shared/acting.ts'
import { DRAWINGS, HAT_MANGO, type Figure } from '../../shared/drawings.ts'
import type { Posed } from '../../shared/poses.ts'
import type { Drawing, Face, Point, Stroke } from '../../shared/types.ts'

type Bodies = { all: Record<Figure, Record<Face, Posed>>; foundIt: Posed }

const sameStrokes = (own: Stroke[], strokes: Stroke[]): boolean =>
  own === strokes || (own.length === strokes.length && own.every((s, i) => s.c === strokes[i]!.c && s.p.length === strokes[i]!.p.length && s.p.every((n, k) => Math.abs(n - strokes[i]!.p[k]!) < 1)))

/** The king of box three has the mango in his hat. */
export const hasMango = ({ strokes }: Drawing): boolean => strokes.length > HAT_MANGO.length && sameStrokes(HAT_MANGO, strokes.slice(0, HAT_MANGO.length))

/** Which ready drawing this is, line for line. One more stroke of hers, and it is hers. */
export function readyFigure({ strokes, image }: Drawing): Figure | null {
  if (image) return null
  if (hasMango({ strokes })) return sameStrokes(DRAWINGS.king.strokes, strokes.slice(HAT_MANGO.length)) ? 'king' : null
  return (Object.keys(DRAWINGS) as Figure[]).find((f) => sameStrokes(DRAWINGS[f].strokes, strokes)) ?? null
}

/**
 * A ready drawing acts in the body of its feeling, once that may be shown.
 * What a child has drawn stays hers, on the page or on paper: it gets brows and a mouth from her own crayon, and nothing is moved.
 */
export function useBody(drawing: Drawing, mouth: Point | undefined, face: Face | null): { drawing: Drawing; mouth?: Point; marks?: number } {
  const figure = useMemo(() => readyFigure(drawing), [drawing])
  const [bodies, setBodies] = useState<Bodies | null>(null)
  useEffect(() => {
    let gone = false
    // Fetched for every ready drawing alike, so asking for it says nothing about the face.
    if (figure) import('../../shared/bodies.ts').then((m) => !gone && setBodies({ all: m.BODIES, foundIt: m.FOUND_IT }), () => {})
    return () => { gone = true }
  }, [figure])
  const own = useMemo(() => (!figure && face && mouth ? act(drawing, mouth, face) : null), [figure, drawing, mouth?.x, mouth?.y, face])
  // A drawing from paper is a picture, and its lines have to be found first.
  const [photo, setPhoto] = useState<{ of: string; acting: Acting } | null>(null)
  const { image } = drawing
  const wanted = image && face && mouth ? `${face} ${mouth.x} ${mouth.y} ${image}` : null
  useEffect(() => {
    let gone = false
    if (wanted) import('./photoFace.ts').then((m) => m.actOnPhoto(drawing, mouth!, face!)).then((acting) => !gone && setPhoto({ of: wanted, acting }), () => {})
    return () => { gone = true }
  }, [wanted])
  if (wanted && photo?.of === wanted) return photo.acting
  if (own) return own
  const posed = figure && face && bodies ? (face === 'laugh' && hasMango(drawing) ? bodies.foundIt : bodies.all[figure][face]) : null
  return posed || { drawing, ...(mouth ? { mouth } : {}) }
}
