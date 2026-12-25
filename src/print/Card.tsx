import type { Figure } from '../../shared/drawings.ts'
import type { ReactNode } from 'react'
import { box, disc, grass, rays } from './ink.ts'
import type { Ink } from './Label.tsx'
import { NAMES } from './names.ts'

const [W, H] = [900, 1100]
const [IN, TOP, FOOT] = [44, 226, H - 176]
const OUTER = box(20, 20, W - 40, H - 40, 2.6, 4, 12)
const INNER = box(IN, IN, W - 2 * IN, H - 2 * IN, 1.6, 8, 4)
const RAYS = rays(W / 2, 560, 1000, 32, 17)
const SUN = disc(W / 2, 560, 292)
const GRASS = grass(IN, W - IN, FOOT + 6, 38, 48)

/** One drawn word, as big as its place allows. */
function Word({ word, x, y, w, h, to = 'middle' }: { word: keyof typeof NAMES; x: number; y: number; w: number; h: number; to?: 'start' | 'middle' | 'end' }) {
  const { w: own, d } = NAMES[word]
  const s = Math.min(w / own, h / 200)
  const left = to === 'start' ? x : to === 'end' ? x + w - own * s : x + (w - own * s) / 2
  return <path transform={`translate(${left} ${y + (h - 200 * s) / 2}) scale(${s})`} d={d} />
}

/** A printed box label: two scripts at the same size above, the figure on its sun, the name in the band below. */
export function Card({ who, ink, no, his = false, children }: { who: Figure; ink: Ink; no: 1 | 2 | 3 | 4; his?: boolean; children: ReactNode }) {
  const scripts = his ? (['ta', 'hi'] as const) : (['hi', 'ta'] as const)
  return (
    <div className="card-label" data-ink={ink}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <path className="stock" d={OUTER} />
        <clipPath id={`in-${no}`}><path d={INNER} /></clipPath>
        <g clipPath={`url(#in-${no})`}>
          <rect className="field" width={W} height={H} />
          <path className="ray" d={RAYS} />
          <path className="sun" d={SUN} />
          <rect className="head" width={W} height={TOP} />
          <path className="ink" d={`M0 ${TOP - 4}h${W}v9H0z${GRASS}M0 ${FOOT}h${W}v${H}H0z`} />
        </g>
        <g className="light">
          <Word word={`${who}.${scripts[0]}`} x={IN + 34} y={IN + 32} w={360} h={TOP - IN - 62} to="start" />
          <Word word={`${who}.${scripts[1]}`} x={W / 2 + 12} y={IN + 32} w={360} h={TOP - IN - 62} to="end" />
          <Word word={his ? 'his' : `${who}.en`} x={IN + 34} y={FOOT + 28} w={W - 2 * IN - 200} h={76} to="start" />
          <Word word={(['no.one', 'no.two', 'no.tri', 'no.four'] as const)[no - 1]!} x={W - IN - 134} y={FOOT + 28} w={100} h={76} to="end" />
        </g>
        <path className="line" d={INNER} />
        <path className="line thick" d={OUTER} />
      </svg>
      <div className="card-figure">{children}</div>
    </div>
  )
}
