import type { Trace } from '../../shared/types.ts'

/** Who did what for this box, with the time each one took. */
export function Curtain({ trace }: { trace: Trace[] }) {
  if (trace.length === 0) return null
  return (
    <details className="curtain">
      <summary>Behind the curtain</summary>
      <ol>
        {trace.map((t, i) => (
          <li key={i}>
            <b>{t.who}</b> {t.did}
            <span className="second">{t.product}, {(t.ms / 1000).toFixed(1)} s. {t.result}</span>
          </li>
        ))}
      </ol>
    </details>
  )
}
