import type { Three } from '../../shared/threes.ts'
import { box, rays } from '../print/ink.ts'
import { LOGO } from '../print/logo.ts'

const AT = [3, 129, 255] as const
export const FIRST_THREE: readonly Three[] = ['en', 'hi', 'ta']
/** What the boxes roll on to while a pointer is over them. */
const ROLLED: readonly Three[] = ['bn', 'te', 'pa']
const FRAME = AT.map((x, i) => box(x + 4, 6, 118, 118, 1.4, [3, 5, 9][i], 5))
const SUN = rays(66, 68, 58, 14, 3)

function Num({ x, three }: { x: number; three: Three }) {
  const word = LOGO[`three.${three}`]
  const s = Math.min(0.39, 74 / word.w)
  return <path transform={`translate(${x + 63 - (word.w * s) / 2} ${65 - 100 * s}) scale(${s})`} d={word.d} />
}

/** One box of the mark, and the numeral in it. */
export function MarkBox({ i, three = FIRST_THREE[i]!, below }: { i: number; three?: Three; /** What waits under the numeral, out of sight. */ below?: Three }) {
  const x = AT[i]!
  return (
    <g className={`m m${i + 1}`}>
      <path className="fill" d={FRAME[i]} />
      {i === 0 && <path className="sun-lines" d={SUN} />}
      <svg className="reel" x={x + 7} y={9} width={112} height={112} viewBox={`${x + 7} 9 112 112`}>
        <g key={three} className="num">
          <Num x={x} three={three} />
          {below && <g transform="translate(0 126)"><Num x={x} three={below} /></g>}
        </g>
      </svg>
      <path className="edge" d={FRAME[i]} />
    </g>
  )
}

/** Three boxes, and in each the number three: once in English, once in Hindi, once in Tamil. */
export function Mark({ name = true, rolls = false }: { name?: boolean; rolls?: boolean }) {
  return (
    <svg className="mark" viewBox={name ? '0 0 696 132' : '0 0 384 132'} aria-hidden="true">
      {/* The name stands behind the boxes, so that it can slide in under them. */}
      {name && <g className="name-in"><Name /></g>}
      {AT.map((x, i) => <MarkBox key={x} i={i} below={rolls ? ROLLED[i] : undefined} />)}
    </svg>
  )
}
export const Name = () => <path className="name" transform="translate(400 32) scale(.255 .34)" d={LOGO.name.d} />

export const Brand = () => <a href="/" className="brand" aria-label="Teen Dabbe, three boxes. Home"><Mark rolls /></a>
