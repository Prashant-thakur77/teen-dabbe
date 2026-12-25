import type { ReactNode } from 'react'
import type { Face } from '../../shared/types.ts'
import { disc, rays } from './ink.ts'

export type Ink = 'king' | 'cat' | 'mango' | 'elephant'

const FIELD = rays(0, 0, 1600, 38, 17, 0.5, 60)
const DISC = disc(0, 0, 100)

/** Sun rays that start behind the figure. The label around them cuts them off. */
export const Rays = () => <svg className="rays" viewBox="-1600 -1600 3200 3200" aria-hidden="true"><path d={FIELD} /></svg>

/** The plain round the figure stands on. */
export const Sun = () => <svg className="disc" viewBox="-104 -104 208 208" aria-hidden="true"><path d={DISC} /></svg>

type Props = {
  ink: Ink
  /** The feeling, once it is known: the label is printed again in its colour. */
  face?: Face | null
  step?: string
  figure: ReactNode
  children: ReactNode
  band: ReactNode
}

/** A whole screen as one printed box label: the figure on its sun, the words beside it, the name band below. */
export function Label({ ink, face = null, step, figure, children, band }: Props) {
  return (
    <div className="label" data-ink={ink} data-face={face ?? undefined} data-step={step}>
      <div className="label-side">{children}</div>
      <div className="label-figure">
        <Rays />
        {face && <div key={face} className="reprint" aria-hidden="true"><Rays /></div>}
        <Sun />
        {figure}
      </div>
      <div className="grass" aria-hidden="true" />
      <div className="label-band">{band}</div>
    </div>
  )
}
