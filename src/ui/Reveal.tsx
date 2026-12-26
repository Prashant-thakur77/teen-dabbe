import { useLayoutEffect, useRef } from 'react'
import type { Face, Point } from '../../shared/types.ts'
import { DUSK, SKIN } from './faceArt.ts'
import { FaceIcon } from './faces.tsx'
import './mood.css'

/** Where a feeling comes from when nobody has touched the mouth. */
const MIDDLE: Point = { x: 500, y: 400 }

/** The page takes the colour of the feeling, from the figure's mouth outwards. */
export function Mood({ face, mouth = MIDDLE }: { face: Face | null; mouth?: Point | undefined }) {
  const at = useRef<HTMLSpanElement>(null)
  const { x, y } = mouth
  useLayoutEffect(() => {
    const box = at.current?.parentElement?.querySelector('.paper')?.getBoundingClientRect()
    if (box) at.current?.style.setProperty('--from', `${box.left + (box.width * x) / 1000}px ${box.top + (box.height * y) / 1000}px`)
  }, [face, x, y])
  useLayoutEffect(() => {
    if (!face) return
    document.documentElement.style.setProperty('--dusk', DUSK[face])
    return () => void document.documentElement.style.removeProperty('--dusk')
  }, [face])
  return face && <span key={face} ref={at} className={`mood mood-${face}`} aria-hidden="true" />
}

/** The face she picked, pressed onto the drawing like a stamp. The words beside it say the same. */
export const Stamp = ({ face }: { face: Face | null }) => face && <span key={face} className="stamp" aria-hidden="true"><FaceIcon face={face} /></span>

/** The feeling bursts out of the figure's mouth and fills its box. The rays stay pale, so every crayon can still be seen. */
export const Burst = ({ face, mouth = MIDDLE }: { face: Face | null; mouth?: Point | undefined }) => face && <span key={face} className="burst" style={{ '--skin': SKIN[face], '--x': `${mouth.x / 10}%`, '--y': `${mouth.y / 10}%` } as React.CSSProperties} aria-hidden="true" />

/** A line set the way it was said. A long one is set smaller. */
export const asSaid = (face: Face | null, line: string): string => `acts said-so${face ? ` as-${face}` : ''}${line.length > 60 ? ' longest' : line.length > 28 ? ' long' : ''}`
