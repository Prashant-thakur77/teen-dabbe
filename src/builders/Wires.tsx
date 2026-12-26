import { useState } from 'react'
import { MOMENTS } from '../../shared/moments.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { REPO } from '../../shared/repo.ts'

/** One matchbox for each call, in the order they run and tied together by a line. The models that rest lie below, shut. */
export function Wires() {
  const [at, setAt] = useState(2)
  const now = MOMENTS[at]!
  const of = (id: string) => PRODUCTS.find((p) => p.id === id)!
  const resting = PRODUCTS.filter((p) => !now.calls.some((c) => c.to === p.id))
  return (
    <div className="wires">
      <div className="wires-when" role="group" aria-label="What happens">
        {MOMENTS.map((m, i) => <button key={m.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{m.when}</button>)}
      </div>
      <div className="wires-now" role="status">
        <ol key={now.id} className="wires-run">
          {now.calls.map((c, i) => {
            const p = of(c.to)
            const place = `${p.file}:${p.line}`
            return (
              <li key={i} data-who={p.who} style={{ '--turn': i } as React.CSSProperties}>
                {i > 0 && <svg className="wire" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 16C14 2 24 2 34 15s22 14 32 1 22-12 34-1" /></svg>}
                <div className="matchbox"><i aria-hidden="true">{i + 1}</i><b>{p.product}</b></div>
                <p>{c.does[0]!.toUpperCase() + c.does.slice(1)}{c.does.endsWith('?') ? '' : '.'} {REPO ? <a href={`${REPO}/blob/main/${p.file}#L${p.line}`}><code>{place}</code></a> : <code>{place}</code>}</p>
              </li>
            )
          })}
        </ol>
        <p className="wires-or">{now.or}</p>
      </div>
      <div className="wires-rest">
        <p>Shut this time</p>
        <ul>{resting.map((p) => <li key={p.id}>{p.product}</li>)}</ul>
      </div>
    </div>
  )
}
