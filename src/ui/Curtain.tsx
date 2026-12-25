import type { Trace } from '../../shared/types.ts'

/** Who did what for this box, with the time each one took. */
export function Curtain({ trace }: { trace: Trace[] }) {
  if (trace.length === 0) return null
  const seconds = trace.reduce((sum, t) => sum + t.ms, 0) / 1000
  return (
    <details className="curtain" lang="en">
      <summary>Behind the curtain <span className="second">{trace.length} {trace.length === 1 ? 'step' : 'steps'}{seconds >= 0.05 && `, ${seconds.toFixed(1)} s of work`}</span></summary>
      <ol>
        {trace.map((t, i) => (
          <li key={i}>
            <b>{t.who}</b> {t.did}
            <span className="second">{t.product}{t.ms >= 50 && `, ${(t.ms / 1000).toFixed(1)} s`}. {t.result}</span>
          </li>
        ))}
      </ol>
    </details>
  )
}
