import { useState } from 'react'
import type { Face } from '../../shared/types.ts'
import { FacePicker, faceWord } from '../ui/faces.tsx'

/** What his phone is sent, before and after the guess. The fields are the real ones, with the long ones cut. */
export function Locked() {
  const [guess, setGuess] = useState<Face | null>(null)
  return (
    <div className="desk lock-desk">
      <pre tabIndex={0} aria-label="What the server sends to his phone"><code>{`GET /api/comic/…
{
  "n": 1,
  "by": "child",
  "drawing": { "strokes": [ … ] },
  "mouth": { "x": 588, "y": 471 },
  "plays": "performed",
  "label": "translated",
  "clip": { "mime": "audio/mpeg", … }
}`}{guess && `

POST /api/comic/…/guess   { "n": 1, "face": "${guess}" }
{ "meant": "angry", "right": ${guess === 'angry'}, "first": true }`}</code></pre>
      <p>{guess ? <><b>{guess === 'angry' ? 'He was right.' : `He heard ${faceWord(guess)}. She picked angry.`}</b> Only now has the word "angry" left the server.</> : <b>No face in there, and not her words either. Guess for him, and look again.</b>}</p>
      <FacePicker label="Guess for him" chosen={guess} keys={false} onPick={setGuess} />
    </div>
  )
}
