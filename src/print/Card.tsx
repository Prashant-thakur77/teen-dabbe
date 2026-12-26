import type { Figure } from '../../shared/drawings.ts'
import type { Face } from '../../shared/types.ts'
import type { ReactNode } from 'react'
import { box, disc, grass, rays } from './ink.ts'
import type { Ink } from './Label.tsx'
import { NAMES } from './names.ts'

const [W, H] = [900, 1170]
const [IN, TOP, FOOT] = [44, 226, 800]
const OUTER = box(20, 20, W - 40, H - 40, 2.6, 4, 12)
const INNER = box(IN, IN, W - 2 * IN, H - 2 * IN, 1.6, 8, 4)
const RAYS = rays(W / 2, 505, 1000, 32, 17)
const SUN = disc(W / 2, 505, 268)
const GRASS = grass(IN, W - IN, FOOT + 6, 38, 48)

const [BAND, GAP] = [TOP - IN - 62, 44]

/** The name in two scripts, together in the middle of the band. The longer one gets most of the room, and never all of it. */
function Title({ words }: { words: readonly [keyof typeof NAMES, keyof typeof NAMES] }) {
  const [a, b] = [NAMES[words[0]], NAMES[words[1]]]
  const room = W - 2 * IN - 64 - GAP
  const size = (own: number, other: number) => Math.min(BAND / 200, Math.max(room - other * (BAND / 200), room * 0.6) / own)
  const [s, z] = a.w > b.w ? [size(a.w, b.w), (room - a.w * size(a.w, b.w)) / b.w] : [(room - b.w * size(b.w, a.w)) / a.w, size(b.w, a.w)]
  const [p, q] = [Math.min(s, BAND / 200), Math.min(z, BAND / 200)]
  const x = (W - GAP - a.w * p - b.w * q) / 2
  const y = (k: number) => IN + 32 + (BAND - 200 * k) / 2
  return <><path transform={`translate(${x} ${y(p)}) scale(${p})`} d={a.d} /><path transform={`translate(${x + a.w * p + GAP} ${y(q)}) scale(${q})`} d={b.d} /></>
}

/** A printed box label: the name in two scripts above, the figure on its sun, and what it says in the band below. */
export function Card({ who, ink, face, no, his = false, line, children }: { who: Figure; ink: Ink; face: Face; no: 1 | 2 | 3 | 4; his?: boolean; line: ReactNode; children: ReactNode }) {
  const scripts = his ? (['ta', 'hi'] as const) : (['hi', 'ta'] as const)
  return (
    <div className="card-label" data-ink={ink} data-face={face}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <path className="stock" d={OUTER} />
        <clipPath id={`in-${no}`}><path d={INNER} /></clipPath>
        <g clipPath={`url(#in-${no})`}>
          <rect className="ground-ink" width={W} height={H} />
          <path className="ray" d={RAYS} />
          <path className="sun" d={SUN} />
          <rect className="head" width={W} height={TOP} />
          <path className="ink" d={`M0 ${TOP - 4}h${W}v9H0z${GRASS}M0 ${FOOT}h${W}v${H}H0z`} />
        </g>
        <g className="light">
          <Title words={[`${who}.${scripts[0]}`, `${who}.${scripts[1]}`]} />
        </g>
        <path className="line" d={INNER} />
        <path className="line thick" d={OUTER} />
      </svg>
      <div className="card-figure">{children}</div>
      <b className="card-no">{his ? <>His box</> : no}</b>
      <div className="card-line">{line}</div>
    </div>
  )
}
