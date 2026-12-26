import type { CSSProperties, ReactNode } from 'react'
import { Rays } from '../print/Label.tsx'
import { Crayon, type Picture } from '../stage/Crayon.tsx'
import * as DRAWN from './lids.ts'

/** The lid of a matchbox: rays in a second tone, and somebody from the site who shows what is decided. */
const Lid = ({ of, wide = 1, children }: { of: Picture; wide?: number; children?: ReactNode }) => (
  <div className="box-top" aria-hidden="true">
    <Rays />
    <div className="box-figure" style={{ '--wide': (of.w / of.h) * wide, '--tall': wide } as CSSProperties}><Crayon picture={of} share={0.2} /></div>
    {children}
  </div>
)

export const HUSHED = <Lid of={DRAWN.HUSHED} />
export const EARS = <Lid of={DRAWN.EARS} wide={0.86} />
export const TWO = <Lid of={DRAWN.TWO} wide={0.86} />
export const SHUT = <Lid of={DRAWN.SHUT} />
export const GONE = <Lid of={DRAWN.GONE}><span className="box-slip">ended</span></Lid>
