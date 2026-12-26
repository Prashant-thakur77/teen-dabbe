import type { CSSProperties } from 'react'
import { useText } from '../text/index.tsx'
import { CRAYONS } from './colours.ts'

/** Six wax crayons that stand in a tray. The one in her hand stands higher. */
export function Sticks({ colour, onPick }: { colour: number; onPick(n: number): void }) {
  const t = useText()
  return (
    <div className="sticks" role="group" aria-label={t.crayons}>
      {CRAYONS.map((c, i) => (
        <button key={c} type="button" className="stick" style={{ '--wax': c } as CSSProperties} aria-label={t.colours[`c${i}` as 'c0']} aria-pressed={i === colour} onClick={() => onPick(i)}>
          <svg viewBox="0 0 36 124" aria-hidden="true">
            <path className="wax" d="M8 34 13 8q5-7 10 0l5 26z" />
            <path className="wax" d="M4 34h28v88H4z" />
            <path className="wrap" d="M4 44h28v66H4z" />
            <path className="stripes" d="M4 52h28M4 60h28" />
          </svg>
        </button>
      ))}
    </div>
  )
}
