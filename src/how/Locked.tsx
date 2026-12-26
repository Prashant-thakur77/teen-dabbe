import { useState } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { NANA, NANA_MOUTH } from '../../shared/nana.ts'
import type { Face } from '../../shared/types.ts'
import { clip } from '../clips.ts'
import { rays } from '../print/ink.ts'
import { Performer } from '../stage/Performer.tsx'
import { FaceIcon, FacePicker, faceWord } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { usePlayer } from '../usePlayer.ts'

const SUN = rays(50, 50, 100, 18, 5)

/** He holds a shut box. What reaches him comes out of it on a strip, and the face stays inside until he has guessed. */
export function Locked() {
  const [guess, setGuess] = useState<Face | null>(null)
  const { playing, play, stop } = usePlayer()
  return (
    <div className="lock">
      <div className="lock-him">
        <div className="lock-nana" aria-hidden="true"><Performer printed drawing={NANA} mouth={NANA_MOUTH} face={null} playing={null} /></div>
        <div className="lock-strip">
          <span className="lock-king" aria-hidden="true"><Performer printed drawing={DRAWINGS.king} mouth={MOUTHS.king} face={null} playing={playing} /></span>
          <button type="button" aria-label={playing ? 'Stop' : 'Hear what he hears'} onClick={() => (playing ? stop() : void play(clip('h1-ta')).catch(() => {}))}><Icon name={playing ? 'stop' : 'play'} /></button>
          <span>translated</span>
        </div>
        <div className={`lock-box${guess ? ' open' : ''}`} aria-hidden="true">
          {guess && <FaceIcon face="angry" />}
          <svg className="lock-lid" viewBox="0 0 100 100"><rect width="100" height="100" /><path d={SUN} /><text x="50" y="76">?</text></svg>
        </div>
      </div>
      <p className="lock-says" role="status">{guess
        ? <><b>{guess === 'angry' ? 'He was right.' : `He heard ${faceWord(guess)}. She picked the angry face.`}</b> Only now has the word "angry" left the server.</>
        : <><b>Three things reach him:</b> her drawing, the voice, and a label. The face is not one of them. Guess for him.</>}</p>
      <FacePicker label="Guess for him" chosen={guess} keys={false} onPick={setGuess} />
      <details className="lock-reply">
        <summary>See the reply his phone gets</summary>
        <pre tabIndex={0} aria-label="What the server sends to his phone"><code>{`GET /api/comic/…
{
  "n": 1,
  "by": "child",
  "drawing": { "strokes": [ … ] },
  "mouth": { "x": 588, "y": 471 },
  "plays": "performed",
  "label": "translated",
  "clip": { "b64": "SUQzBAAA…" }
}`}{guess && `

POST /api/comic/…/guess
{ "n": 1, "face": "${guess}" }

{ "meant": "angry",
  "right": ${guess === 'angry'}, "first": true }`}</code></pre>
      </details>
    </div>
  )
}
