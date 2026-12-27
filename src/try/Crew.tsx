import { PRODUCTS } from '../../shared/products.ts'
import { FIGURES } from '../how/helpers.ts'
import { HELPERS } from '../how/trip.ts'
import { Crayon } from '../stage/Crayon.tsx'

const placeOf = (p: (typeof PRODUCTS)[number], who: string) => {
  const { file, line } = PRODUCTS.find((x) => x.id === p.at?.[who]) ?? p
  return `${file}:${line}`
}

/** Six printed bands, one for each helper: who it is, what it does, and the models that do it. */
export function Crew() {
  return (
    <ul className="crew">
      {HELPERS.map((h) => {
        const picture = FIGURES[h.who]!
        return (
          <li key={h.who} style={{ '--on': picture.ground, '--floor': picture.floor[0], '--from': `${(picture.floor[1] / picture.h) * 100}%` } as React.CSSProperties}>
            <Crayon picture={picture} />
            <h3><a href="/how#helpers"><span lang="hi" className="print">{h.hi}</span> <span>{h.who}, {h.means}</span></a></h3>
            <p>{h.job}</p>
            <ul>{PRODUCTS.filter((p) => p.who.includes(h.who)).map((p) => <li key={p.id}><b>{p.product}</b> <code>{placeOf(p, h.who)}</code></li>)}</ul>
          </li>
        )
      })}
    </ul>
  )
}
