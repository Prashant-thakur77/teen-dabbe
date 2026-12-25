import { useState } from 'react'
import { MOMENTS } from '../../shared/moments.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { REPO } from '../../shared/repo.ts'

/** Nine boxes, one for each model. The moment picked on the left slides open the ones it needs. */
export function Wires() {
  const [at, setAt] = useState(2)
  const now = MOMENTS[at]!
  const of = (id: string) => PRODUCTS.find((p) => p.id === id)!
  return (
    <div className="wires">
      <div className="wires-when" role="group" aria-label="What happens">
        {MOMENTS.map((m, i) => <button key={m.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{m.when}</button>)}
      </div>
      <ul className="wires-boxes" aria-hidden="true">
        {PRODUCTS.map((p) => {
          const turns = now.calls.flatMap((c, i) => (c.to === p.id ? [i + 1] : []))
          return (
            <li key={p.id} data-who={p.who} className={turns.length ? 'open' : ''} style={{ '--turn': turns[0] ?? 0 } as React.CSSProperties}>
              <i>{turns.join(' ')}</i><span>{p.product}</span>
            </li>
          )
        })}
      </ul>
      <div className="wires-steps" role="status">
        <ol key={now.id}>
          {now.calls.map((c, i) => {
            const p = of(c.to)
            const place = `${p.file}:${p.line}`
            return (
              <li key={i}><b>{p.product}</b> {c.does} {REPO ? <a href={`${REPO}/blob/main/${p.file}#L${p.line}`}><code>{place}</code></a> : <code>{place}</code>}</li>
            )
          })}
        </ol>
        <p>{now.or}</p>
      </div>
    </div>
  )
}
