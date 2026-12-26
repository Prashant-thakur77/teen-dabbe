import { useState, type CSSProperties } from 'react'
import { readActed, type Acted } from '../../shared/acted.ts'
import { LANGS, type Face } from '../../shared/types.ts'
import { en } from '../text/en.ts'
import { FaceIcon } from '../ui/faces.tsx'
import { useSeen } from '../ui/useSeen.ts'
import './rulers.css'

const FOUND = readActed()

type Scale = { name: string; tab: string; k: 0 | 2 | 3 | 4; from: number; to: number; each: number; unit: string; without?: Face; note?: string }
/** Nought is the plain reading of the same line. */
const SCALES: Scale[] = [
  { name: 'Higher or lower', tab: 'Height', k: 0, from: -4, to: 16, each: 4, unit: 'piano keys', without: 'whisper', note: 'too little voice to measure' },
  { name: 'Louder or softer', tab: 'Loudness', k: 2, from: -12, to: 8, each: 4, unit: 'decibels' },
  { name: 'Longer', tab: 'Length', k: 3, from: 0, to: 125, each: 25, unit: 'per cent' },
  { name: 'Voice or breath', tab: 'Breath', k: 4, from: -75, to: 25, each: 25, unit: 'per cent' },
]

/** What each feeling does to a plain line, measured in every language and laid along four school rulers. */
export function Rulers() {
  const [only, setOnly] = useState<Face | null>(null)
  const [at, setAt] = useState(0)
  const [ref, seen] = useSeen<HTMLDivElement>(0.2)
  if (!FOUND) return null
  const { all, byFace } = FOUND
  return (
    <section className="rulers" aria-labelledby="rulers">
      <div className="rulers-top">
        <h2 id="rulers">Even a ruler can tell them apart</h2>
        <div>
          <p className="lead">We laid {all.total} performed clips beside the plain reading of the same line. Then a simple rule learned from {LANGS.length - 1} languages and named the feeling in the one it had not heard.</p>
          <p className="rulers-sum"><b>{all.right} of {all.total}</b> <span>named right. Luck would get {all.total / byFace.length}.</span></p>
        </div>
      </div>
      <div className="rulers-faces" role="group" aria-label="Follow one feeling along the rulers">
        {byFace.map(({ face, named }) => (
          <button key={face} type="button" data-face={face} aria-pressed={only === face} onClick={() => setOnly(only === face ? null : face)}>
            <FaceIcon face={face} />
            <span><b>{en.faces[face]}</b> <span>{named.right} of {named.total}</span></span>
          </button>
        ))}
      </div>
      <p className="rulers-note">The face stands at the middle clip, and half of all clips lie on its bar.</p>
      {/* On a phone one ruler lies on the desk at a time. */}
      <div className="rulers-tabs" role="group" aria-label="Which ruler">
        {SCALES.map((s, i) => <button key={s.tab} type="button" aria-pressed={at === i} onClick={() => setAt(i)}>{s.tab}</button>)}
      </div>
      <div ref={ref} className={`rulers-all${seen ? ' laid' : ''}`} data-only={only ?? undefined}>
        {SCALES.map((s, i) => <Ruler key={s.name} scale={s} faces={byFace} only={only} away={at !== i} />)}
      </div>
      <p className="rulers-note">A ruler does not feel anything. For that you need people: <a href="/results">see what people heard</a>.</p>
    </section>
  )
}

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`

function Ruler({ scale: { name, k, from, to, each, unit, without, note }, faces, only, away }: { away: boolean; scale: Scale; faces: Acted['byFace']; only: Face | null }) {
  const place = (n: number) => (Math.max(from, Math.min(to, n)) - from) / (to - from)
  const marks = Array.from({ length: Math.round((to - from) / each) + 1 }, (_, i) => from + i * each)
  const shown = faces.filter((f) => f.face !== without)
  return (
    <figure className={`ruler${away ? ' put-by' : ''}`}>
      <figcaption>{name} <span>{unit}</span></figcaption>
      <div className="lanes" style={{ '--nought': place(0) } as CSSProperties}>
        {shown.map(({ face, change, half }) => (
          <div key={face} className={`lane${only && only !== face ? ' stepped-back' : ''}`} data-face={face} style={{ '--from': place(half.from[k]), '--to': place(half.to[k]), '--at': place(change[k]) } as CSSProperties}>
            <i />
            <FaceIcon face={face} />
            <span className="unseen">{en.faces[face]}: {signed(Math.round(change[k]))} {unit}</span>
          </div>
        ))}
        {without && <p className={only && only !== without ? 'stepped-back' : ''}><FaceIcon face={without} /> <span><span className="unseen">{en.faces[without]}: </span>{note}</span></p>}
      </div>
      <div className="wood" aria-hidden="true">
        {marks.map((m) => <span key={m} style={{ '--at': place(m) } as CSSProperties}>{m === 0 ? 'plain' : signed(m)}</span>)}
      </div>
    </figure>
  )
}
