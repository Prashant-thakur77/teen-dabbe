import { FaceIcon } from '../ui/faces.tsx'

export type What = 'drawing' | 'tape' | 'words' | 'face' | 'guesses' | 'names' | 'count'
/** Held for good, closed in an envelope until he has guessed, only after a tick, or thrown away. */
export type How = 'yes' | 'later' | 'ask' | 'gone'

const SHAPES: Record<What, React.ReactNode> = {
  drawing: <>
    <path className="t-paper" d="M9 7l46-2 2 50-47 3z" />
    <path className="t-red" d="M22 27l2-13 6 7 5-10 5 9 6-6-2 13z" />
    <path className="t-line" d="M22 28c-2 20 23 20 22 0M29 34v2M38 34v2M28 42c3 3 9 3 12-1" />
  </>,
  tape: <>
    <path className="t-red" d="M5 14l54-1 1 37-55 1z" />
    <path className="t-paper" d="M13 21h38v16H13z" />
    <path className="t-line" d="M18 29a4 4 0 1 0 8 0 4 4 0 1 0-8 0M38 29a4 4 0 1 0 8 0 4 4 0 1 0-8 0M17 50l4-7h22l4 7" />
  </>,
  words: <>
    <path className="t-paper" d="M6 11l52-2 1 32-31 1-9 11-1-10-11 1z" />
    <path className="t-line" d="M15 21l33-1M15 31l22-1" />
  </>,
  face: <FaceIcon face="laugh" place={{ x: 5, y: 5, width: 54, height: 54 }} />,
  guesses: <>
    <path className="t-paper" d="M7 8l50-1 1 49-51 1z" />
    <path className="t-blue" d="M17 45c4-30 9-30 8-4 5-28 10-27 8 1 5-24 9-22 9 0 3-12 6-13 8-5" />
    <path className="t-line" d="M17 16l5 5 9-10" />
  </>,
  names: <>
    <path className="t-sun" d="M5 32l15-17 38-1 1 35-38 2z" />
    <path className="t-line" d="M19 32h.1M29 27c4-6 5 6 9 0s5 5 12-1M29 39l19-1" />
  </>,
  count: <path className="t-line t-thick" d="M13 14l2 37M25 13l1 38M37 14l1 37M49 13l1 38M6 45l52-25" />,
}

/** The thing itself, drawn small, and what holds it. */
export function Thing({ what, how }: { what: What; how: How }) {
  return (
    <svg viewBox={how === 'gone' ? '0 0 64 92' : '0 0 64 64'} className={`thing h-${how}`} aria-hidden="true">
      <g className="t-it">{SHAPES[what]}</g>
      {how === 'later' && <><path className="t-letter" d="M1 30l62-1 1 34-63 1z" /><path className="t-line" d="M2 31l30 19 30-20" /></>}
      {how === 'ask' && <><path className="t-paper" d="M37 38l24-1 1 24-25 1z" /></>}
      {how === 'gone' && <><path className="t-bin" d="M6 47l52-1-6 43-40 1z" /><path className="t-line" d="M22 56l2 26M32 56v26M42 56l-2 26M3 47l58-1" /></>}
    </svg>
  )
}
