import type { Trace } from '../../shared/types.ts'
import { fill, useText } from '../text/index.tsx'

/** Who did what for this box, with the time each one took. */
export function Curtain({ trace }: { trace: Trace[] }) {
  const t = useText()
  if (trace.length === 0) return null
  const seconds = trace.reduce((sum, step) => sum + step.ms, 0) / 1000
  return (
    <details className="curtain">
      <summary>{t.behind} <span className="second">{fill(t.behindWork, { n: trace.length, s: seconds.toFixed(1) })}</span></summary>
      <ol lang="en">
        {trace.map(({ who, did, product, ms, result }, i) => (
          <li key={i}>
            <b>{who}</b> {did}
            <span className="second">{product}{ms >= 50 && `, ${(ms / 1000).toFixed(1)} s`}. {result}</span>
          </li>
        ))}
      </ol>
    </details>
  )
}
