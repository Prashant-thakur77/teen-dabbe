import { box, rays } from '../print/ink.ts'
import { LOGO } from '../print/logo.ts'

const AT = [3, 129, 255] as const
const NUMERAL = ['three.en', 'three.hi', 'three.ta'] as const
const FRAME = AT.map((x, i) => box(x + 4, 6, 118, 118, 1.4, [3, 5, 9][i], 5))
const SUN = rays(66, 68, 58, 14, 3)

/** Three boxes, and in each the number three: once in English, once in Hindi, once in Tamil. */
export function Mark({ name = true }: { name?: boolean }) {
  return (
    <svg className="mark" viewBox={name ? '0 0 696 132' : '0 0 384 132'} aria-hidden="true">
      {AT.map((x, i) => {
        const word = LOGO[NUMERAL[i]!]
        const s = Math.min(0.39, 74 / word.w)
        return (
          <g key={x} className={`m${i + 1}`}>
            <path className="fill" d={FRAME[i]} />
            {i === 0 && <path className="sun-lines" d={SUN} />}
            <path className="num" transform={`translate(${x + 63 - (word.w * s) / 2} ${65 - 100 * s}) scale(${s})`} d={word.d} />
            <path className="edge" d={FRAME[i]} />
          </g>
        )
      })}
      {name && <path className="name" transform="translate(400 32) scale(.255 .34)" d={LOGO.name.d} />}
    </svg>
  )
}

export const Brand = () => <a href="/" className="brand" aria-label="Teen Dabbe, three boxes. Home"><Mark /></a>
